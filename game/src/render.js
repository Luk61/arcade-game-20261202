// The 1280x720 playfield is scaled to fit the window and centred, the
// starfield scrolls behind everything, and the HUD is drawn in the same
// logical pixels every frame: SCORE top centre, lives top left, WAVE top
// right — so every screenshot carries all three at a glance.

import { ENEMIES, FIELD, FONT, PALETTE, POWERUPS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Clicking anywhere on the title or game-over screen starts a run. */
export function hitTest(x, y) {
  if (x >= 0 && x <= FIELD.width && y >= 0 && y <= FIELD.height) return { type: 'start' };
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function toField(px, py) {
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function text(str, x, y, size, color, align = 'center', weight = '700') {
    context.fillStyle = color;
    context.font = `${weight} ${size}px ${FONT}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(str, x, y);
  }

  function panel(x, y, w, h, alpha = 0.82) {
    context.fillStyle = `rgba(13, 19, 48, ${alpha})`;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(x, y, w, h, 14);
    context.fill();
    context.stroke();
  }

  function drawStars(state) {
    for (const s of state.stars) {
      const a = 0.45 + 0.55 * Math.abs(Math.sin(s.twinkle));
      context.globalAlpha = a;
      circle(s.x, s.y, s.size, PALETTE.star);
    }
    context.globalAlpha = 1;
  }

  function drawNebula() {
    const blobs = [
      [220, 150, 260, PALETTE.nebula1], [1050, 420, 300, PALETTE.nebula2],
      [900, 120, 180, PALETTE.nebula1], [180, 560, 220, PALETTE.nebula2],
    ];
    for (const [x, y, r, color] of blobs) {
      const g = context.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(5, 8, 24, 0)');
      context.fillStyle = g;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawShip(ship, time) {
    const blink = ship.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) return;
    context.save();
    context.translate(ship.x, ship.y);
    if (ship.shield) {
      context.strokeStyle = PALETTE.green;
      context.lineWidth = 2;
      context.globalAlpha = 0.7 + 0.3 * Math.sin(time * 6);
      context.beginPath();
      context.arc(0, 0, 30, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    // Engine flame.
    const flame = 10 + Math.sin(time * 30) * 4;
    context.fillStyle = PALETTE.fire;
    context.beginPath();
    context.moveTo(-7, 14);
    context.lineTo(0, 14 + flame);
    context.lineTo(7, 14);
    context.closePath();
    context.fill();
    // Cyan dart hull with a bright cockpit.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.moveTo(0, -22);
    context.lineTo(16, 14);
    context.lineTo(6, 8);
    context.lineTo(-6, 8);
    context.lineTo(-16, 14);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(0, -4, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawEnemy(enemy) {
    const def = ENEMIES[enemy.kind];
    context.save();
    context.translate(enemy.x, enemy.y);
    if (enemy.kind === 'asteroid') {
      context.rotate(enemy.spin);
      context.fillStyle = def.color;
      context.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const r = enemy.radius * (0.78 + (i % 3) * 0.12);
        if (i === 0) context.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else context.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      context.closePath();
      context.fill();
      context.fillStyle = 'rgba(5, 8, 24, 0.5)';
      circle(-8, -6, 7, 'rgba(5, 8, 24, 0.5)');
      circle(9, 8, 5, 'rgba(5, 8, 24, 0.5)');
    } else if (enemy.kind === 'weaver') {
      context.fillStyle = def.color;
      context.beginPath();
      context.moveTo(0, -enemy.radius);
      context.lineTo(enemy.radius, 0);
      context.lineTo(0, enemy.radius);
      context.lineTo(-enemy.radius, 0);
      context.closePath();
      context.fill();
      circle(0, 0, 5, '#ffffff');
    } else {
      // Drone / gunner: magenta hexagon with a glowing core.
      context.fillStyle = def.color;
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) context.moveTo(Math.cos(a) * enemy.radius, Math.sin(a) * enemy.radius);
        else context.lineTo(Math.cos(a) * enemy.radius, Math.sin(a) * enemy.radius);
      }
      context.closePath();
      context.fill();
      circle(0, 0, enemy.kind === 'gunner' ? 9 : 6, '#ffd7ec');
      if (enemy.kind === 'gunner') {
        context.fillStyle = PALETTE.fire;
        context.fillRect(-3, enemy.radius - 4, 6, 10);
      }
    }
    // Hit points as a small bar for tough enemies, only once damaged:
    // a full bar floating above a fresh enemy reads as a stray dash.
    if (def.hp > 1 && enemy.hp < def.hp) {
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.fillRect(-enemy.radius, -enemy.radius - 12, enemy.radius * 2, 4);
      context.fillStyle = PALETTE.gold;
      context.fillRect(-enemy.radius, -enemy.radius - 12, enemy.radius * 2 * (enemy.hp / def.hp), 4);
    }
    context.restore();
  }

  function drawHud(state, best) {
    // Top bar.
    context.fillStyle = 'rgba(5, 8, 24, 0.72)';
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 64, FIELD.width, 2);
    // Lives, top left, as little cyan ships.
    text('LIVES', 24, 34, 20, PALETTE.muted, 'left');
    for (let i = 0; i < 3; i += 1) {
      const x = 108 + i * 30;
      const y = 34;
      context.fillStyle = i < state.lives ? PALETTE.player : 'rgba(143, 163, 200, 0.25)';
      context.beginPath();
      context.moveTo(x, y - 11);
      context.lineTo(x + 9, y + 8);
      context.lineTo(x, y + 3);
      context.lineTo(x - 9, y + 8);
      context.closePath();
      context.fill();
    }
    // Score, top centre, big.
    text('SCORE', FIELD.width / 2, 20, 15, PALETTE.muted);
    text(String(state.score).padStart(6, '0'), FIELD.width / 2, 46, 30, PALETTE.text);
    // Wave, top right.
    text('WAVE', FIELD.width - 24, 20, 15, PALETTE.muted, 'right');
    text(String(state.wave).padStart(2, '0'), FIELD.width - 24, 46, 30, PALETTE.gold, 'right');
    // Best score, small, under the wave.
    text(`BEST ${Math.max(best, state.score)}`, FIELD.width - 24, 82, 13, PALETTE.muted, 'right');
    // Power-up timers, under the lives.
    let ty = 84;
    if (state.ship.shield) { text('SHIELD', 24, ty, 14, PALETTE.green, 'left'); ty += 20; }
    if (state.time < state.ship.doubleUntil) { text('DOUBLE SHOT', 24, ty, 14, '#37c8ff', 'left'); ty += 20; }
    if (state.time < state.ship.rapidUntil) { text('RAPID FIRE', 24, ty, 14, PALETTE.gold, 'left'); ty += 20; }
    // Wave banner and power-up message, centred.
    if (state.waveBanner > 0) {
      context.globalAlpha = Math.min(1, state.waveBanner);
      text(state.bannerText, FIELD.width / 2, 300, 64, PALETTE.gold);
      context.globalAlpha = 1;
    } else if (state.messageTimer > 0) {
      text(state.message, FIELD.width / 2, 120, 26, PALETTE.green);
    }
  }

  function drawTitle(state, best) {
    drawStars(state);
    drawNebula();
    // A few enemies drifting behind the title for depth.
    for (const enemy of state.enemies) drawEnemy(enemy);
    panel(290, 170, 700, 380);
    text('NOVA DRIFT', 640, 240, 72, PALETTE.player);
    text('a neon arcade shooter', 640, 292, 22, PALETTE.muted, 'center', '400');
    text('Arrows / WASD or drag to fly  •  Space or click to fire', 640, 350, 20, PALETTE.text, 'center', '400');
    text('Blast drones, dodge asteroids, grab power-ups.', 640, 382, 20, PALETTE.text, 'center', '400');
    text('3 lives. Clear each wave to face the next.', 640, 414, 20, PALETTE.text, 'center', '400');
    if (best > 0) text(`BEST SCORE  ${best}`, 640, 462, 20, PALETTE.gold);
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.roundRect(520, 488, 240, 44, 10);
    context.fill();
    text('CLICK OR PRESS SPACE', 640, 511, 18, '#04121a');
  }

  function drawOver(state, best) {
    panel(340, 190, 600, 340);
    text('GAME OVER', 640, 268, 64, PALETTE.danger);
    text('FINAL SCORE', 640, 340, 18, PALETTE.muted);
    text(String(state.score), 640, 392, 56, PALETTE.text);
    text(`BEST  ${Math.max(best, state.score)}    •    WAVE REACHED  ${state.wave}`, 640, 448, 20, PALETTE.gold, 'center', '400');
    text('Click or press Space to fly again', 640, 496, 18, PALETTE.muted, 'center', '400');
  }

  function draw(state, screen, best, pointer) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStars(state);
    drawNebula();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    // Playfield entities.
    for (const p of state.powerups) {
      const def = POWERUPS[p.kind];
      const bob = Math.sin(p.phase) * 3;
      context.fillStyle = def.color;
      context.beginPath();
      context.arc(p.x, p.y + bob, 16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#04121a';
      context.font = `700 20px ${FONT}`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(def.letter, p.x, p.y + bob + 1);
      text(def.label, p.x, p.y + bob + 30, 12, def.color);
    }
    for (const enemy of state.enemies) drawEnemy(enemy);
    for (const b of state.bullets) {
      context.fillStyle = PALETTE.bullet;
      context.fillRect(b.x - 2, b.y - 12, 4, 14);
      circle(b.x, b.y - 12, 3, '#ffffff');
    }
    for (const b of state.enemyBullets) circle(b.x, b.y, 6, PALETTE.fire);
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.max);
      circle(p.x, p.y, p.size, p.color);
    }
    context.globalAlpha = 1;
    if (!state.over) drawShip(state.ship, state.time);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      panel(440, 290, 400, 140);
      text('PAUSED', 640, 340, 44, PALETTE.text);
      text('Press P or Space to keep flying', 640, 388, 18, PALETTE.muted, 'center', '400');
    } else if (screen === SCREEN_OVER) {
      drawOver(state, best);
    }
  }

  return { draw, toField };
}
