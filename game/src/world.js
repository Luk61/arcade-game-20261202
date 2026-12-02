// The game state: ship, bullets, enemies, power-ups, particles, score,
// lives and waves. Pure logic, no drawing and no DOM: the renderer paints
// whatever is here, and the same seed always spawns the same waves.

import {
  ENEMIES, FIELD, INVULN_TIME, POWERUP_CHANCE, POWERUP_KEYS, POWERUP_TIME,
  SHIP_SPEED, START_LIVES, WAVE_BONUS,
} from './config.js';

export const EVENT_KILL = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_GAME_OVER = 8;
export const EVENT_POWERUP = 16;

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const state = {
    ship: { x: FIELD.width / 2, y: 620, vx: 0, vy: 0, invuln: 0, shield: false, doubleUntil: 0, rapidUntil: 0 },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    particles: [],
    powerups: [],
    stars: [],
    score: 0,
    lives: START_LIVES,
    wave: 1,
    waveTotal: 0,
    spawnQueue: [],
    spawnTimer: 0,
    fireTimer: 0,
    time: 0,
    over: false,
    waveBanner: 0,
    bannerText: '',
    message: '',
    messageTimer: 0,
  };

  function makeStars() {
    state.stars = [];
    for (let i = 0; i < 110; i += 1) {
      state.stars.push({
        x: random() * FIELD.width, y: random() * FIELD.height,
        size: 0.6 + random() * 1.8, speed: 12 + random() * 40, twinkle: random() * 6.28,
      });
    }
  }

  /** Build the spawn queue for a wave: a mix that grows harder each wave. */
  function buildWave(n) {
    const queue = [];
    const total = 8 + 3 * n;
    for (let i = 0; i < total; i += 1) {
      let kind = 'drone';
      const roll = random();
      if (n >= 2 && roll < 0.22) kind = 'asteroid';
      else if (n >= 2 && roll < 0.42) kind = 'weaver';
      else if (n >= 3 && roll < 0.55) kind = 'gunner';
      queue.push(kind);
    }
    return queue;
  }

  function startWave(n) {
    state.wave = n;
    state.spawnQueue = buildWave(n);
    state.waveTotal = state.spawnQueue.length;
    state.spawnTimer = 0.6;
    state.waveBanner = 2.2;
    state.bannerText = `WAVE ${n}`;
  }

  function spawnEnemy(kind) {
    const def = ENEMIES[kind];
    state.enemies.push({
      kind, x: 60 + random() * (FIELD.width - 120), y: -40,
      vx: 0, vy: def.speed, hp: def.hp, radius: def.radius,
      phase: random() * 6.28, spin: random() * 6.28, shootTimer: 1 + random() * 2,
    });
  }

  function explode(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * 6.28;
      const speed = 60 + random() * 240;
      state.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0.4 + random() * 0.5, max: 0.9, color, size: 2 + random() * 3,
      });
    }
  }

  function dropPowerup(x, y) {
    if (random() > POWERUP_CHANCE) return;
    const kind = POWERUP_KEYS[Math.floor(random() * POWERUP_KEYS.length)];
    state.powerups.push({ kind, x, y, vy: 70, phase: 0 });
  }

  function reset() {
    state.ship = { x: FIELD.width / 2, y: 620, vx: 0, vy: 0, invuln: 0, shield: false, doubleUntil: 0, rapidUntil: 0 };
    state.bullets = [];
    state.enemyBullets = [];
    state.enemies = [];
    state.particles = [];
    state.powerups = [];
    state.score = 0;
    state.lives = START_LIVES;
    state.time = 0;
    state.over = false;
    state.message = '';
    state.messageTimer = 0;
    makeStars();
    startWave(1);
  }

  /**
   * Advance the world one fixed step. held: {left,right,up,down,fire,mouse}
   * where mouse is {x,y,down} in field pixels or null. Returns event flags.
   */
  function step(dt, held) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    const ship = state.ship;
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (ship.invuln > 0) ship.invuln -= dt;

    // Move: keyboard, or drag the ship with the pointer.
    let mx = 0;
    let my = 0;
    if (held.mouse && held.mouse.down) {
      const dx = held.mouse.x - ship.x;
      const dy = held.mouse.y - ship.y;
      mx = Math.max(-1, Math.min(1, dx / 24));
      my = Math.max(-1, Math.min(1, dy / 24));
    } else {
      if (held.left) mx -= 1;
      if (held.right) mx += 1;
      if (held.up) my -= 1;
      if (held.down) my += 1;
    }
    ship.x = Math.max(24, Math.min(FIELD.width - 24, ship.x + mx * SHIP_SPEED * dt));
    ship.y = Math.max(120, Math.min(FIELD.height - 24, ship.y + my * SHIP_SPEED * dt));

    // Fire: hold Space or the mouse button.
    state.fireTimer -= dt;
    const firing = held.fire || (held.mouse && held.mouse.down);
    const interval = state.time < ship.rapidUntil ? 0.09 : 0.17;
    if (firing && state.fireTimer <= 0) {
      state.fireTimer = interval;
      const spread = state.time < ship.doubleUntil;
      state.bullets.push({ x: ship.x, y: ship.y - 22, vx: 0, vy: -720 });
      if (spread) {
        state.bullets.push({ x: ship.x - 14, y: ship.y - 12, vx: -70, vy: -700 });
        state.bullets.push({ x: ship.x + 14, y: ship.y - 12, vx: 70, vy: -700 });
      }
    }

    // Spawn the wave, one enemy at a time.
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(state.spawnQueue.shift());
        state.spawnTimer = Math.max(0.35, 1.1 - state.wave * 0.07);
      }
    }

    // Enemies drift down; weavers zigzag, gunners shoot amber fire.
    for (const enemy of state.enemies) {
      enemy.phase += dt * 3;
      if (enemy.kind === 'weaver') enemy.x += Math.sin(enemy.phase) * 140 * dt;
      else if (enemy.kind === 'asteroid') enemy.spin += dt;
      enemy.y += enemy.vy * dt;
      if (enemy.kind === 'gunner') {
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0 && enemy.y > 0 && enemy.y < 420) {
          enemy.shootTimer = 2.2;
          const dx = ship.x - enemy.x;
          const dy = ship.y - enemy.y;
          const len = Math.hypot(dx, dy) || 1;
          state.enemyBullets.push({ x: enemy.x, y: enemy.y + 20, vx: (dx / len) * 260, vy: (dy / len) * 260 });
        }
      }
    }
    state.enemies = state.enemies.filter((e) => e.y < FIELD.height + 60);

    // Bullets fly.
    for (const b of state.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
    state.bullets = state.bullets.filter((b) => b.y > -20 && b.x > -20 && b.x < FIELD.width + 20);
    for (const b of state.enemyBullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
    state.enemyBullets = state.enemyBullets.filter((b) => b.y > -20 && b.y < FIELD.height + 20 && b.x > -20 && b.x < FIELD.width + 20);

    // Player bullets hit enemies.
    for (const b of state.bullets) {
      for (const enemy of state.enemies) {
        const r = enemy.radius + 6;
        if (dist2(b, enemy) < r * r) {
          b.dead = true;
          enemy.hp -= 1;
          explode(b.x, b.y, ENEMIES[enemy.kind].color, 4);
          if (enemy.hp <= 0) {
            enemy.dead = true;
            state.score += ENEMIES[enemy.kind].score;
            explode(enemy.x, enemy.y, ENEMIES[enemy.kind].color, 16);
            dropPowerup(enemy.x, enemy.y);
            events |= EVENT_KILL;
          }
          break;
        }
      }
    }
    state.bullets = state.bullets.filter((b) => !b.dead);
    state.enemies = state.enemies.filter((e) => !e.dead);

    // Power-ups drift down; the ship collects them.
    for (const p of state.powerups) {
      p.y += p.vy * dt;
      p.phase += dt * 4;
      if (dist2(p, ship) < 46 * 46) {
        p.dead = true;
        if (p.kind === 'shield') ship.shield = true;
        else if (p.kind === 'double') ship.doubleUntil = state.time + POWERUP_TIME;
        else ship.rapidUntil = state.time + POWERUP_TIME;
        state.message = p.kind === 'shield' ? 'SHIELD UP!' : p.kind === 'double' ? 'DOUBLE SHOT!' : 'RAPID FIRE!';
        state.messageTimer = 1.6;
        events |= EVENT_POWERUP;
      }
    }
    state.powerups = state.powerups.filter((p) => !p.dead && p.y < FIELD.height + 20);

    // Enemy or enemy fire hits the ship.
    if (ship.invuln <= 0) {
      let hit = false;
      for (const enemy of state.enemies) {
        const r = enemy.radius + 16;
        if (dist2(enemy, ship) < r * r) { enemy.dead = true; explode(enemy.x, enemy.y, '#ff2e88', 14); hit = true; break; }
      }
      if (!hit) {
        for (const b of state.enemyBullets) {
          if (dist2(b, ship) < 18 * 18) { b.dead = true; hit = true; break; }
        }
      }
      if (hit) {
        state.enemyBullets = state.enemyBullets.filter((b) => !b.dead);
        state.enemies = state.enemies.filter((e) => !e.dead);
        if (ship.shield) {
          ship.shield = false;
          ship.invuln = 1.2;
          explode(ship.x, ship.y, '#37e6a0', 12);
        } else {
          state.lives -= 1;
          ship.invuln = INVULN_TIME;
          explode(ship.x, ship.y, '#22e6ff', 22);
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_GAME_OVER;
          }
        }
      }
    }

    // Stars twinkle and drift; particles fade.
    for (const s of state.stars) {
      s.y += s.speed * dt;
      s.twinkle += dt * 2;
      if (s.y > FIELD.height) { s.y = -2; s.x = random() * FIELD.width; }
    }
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    state.particles = state.particles.filter((p) => p.life > 0);

    // Wave cleared: bonus, then the next wave.
    if (!state.over && state.spawnQueue.length === 0 && state.enemies.length === 0) {
      state.score += WAVE_BONUS * state.wave;
      events |= EVENT_WAVE_CLEAR;
      startWave(state.wave + 1);
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
