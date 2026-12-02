// The screenshot scenes behind ?shot=start|play|wave|end. Each one sets
// the real world to a believable moment — a live wave, a real score — so
// each frame is what a real game looks like and the same seed always gives
// the same frame. Every scene keeps the HUD on screen: SCORE top centre,
// lives top left, WAVE top right.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function placeEnemy(world, kind, x, y, hp) {
  const enemy = { kind, x, y, vx: 0, vy: 0, hp, radius: kind === 'asteroid' ? 30 : kind === 'gunner' ? 26 : kind === 'weaver' ? 18 : 22, phase: 0.6, spin: 0.4, shootTimer: 2 };
  world.state.enemies.push(enemy);
  return enemy;
}

export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  // reset() starts wave 1 with its banner up; staged scenes set their own
  // wave, so the stale "WAVE 1" banner must never show through.
  state.waveBanner = 0;
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    // Title scene: a few drones and an asteroid drifting behind the panel.
    placeEnemy(world, 'drone', 300, 180, 1);
    placeEnemy(world, 'drone', 980, 140, 1);
    placeEnemy(world, 'asteroid', 820, 520, 2);
    placeEnemy(world, 'weaver', 480, 110, 1);
    state.ship.x = 640;
    state.ship.y = 620;
    return { screen: SCREEN_TITLE, best: 1250 };
  }
  if (name === 'end') {
    // Game over: final score 2,870, reached wave 4, no lives left.
    state.score = 2870;
    state.lives = 0;
    state.wave = 4;
    state.over = true;
    state.spawnQueue = [];
    placeEnemy(world, 'drone', 320, 200, 1);
    placeEnemy(world, 'asteroid', 940, 260, 2);
    state.ship.x = 640;
    state.ship.y = 620;
    return { screen: SCREEN_OVER, best: 2870 };
  }
  if (name === 'wave') {
    // Later wave: wave 5, score 3,420, a gunner firing amber shots, a
    // shield power-up drifting down, and a clear escape lane on the left.
    state.score = 3420;
    state.lives = 3;
    state.wave = 5;
    state.spawnQueue = ['drone', 'weaver', 'gunner'];
    state.ship.x = 380;
    state.ship.y = 600;
    placeEnemy(world, 'gunner', 880, 170, 3);
    placeEnemy(world, 'weaver', 700, 260, 1);
    placeEnemy(world, 'weaver', 1020, 300, 1);
    placeEnemy(world, 'drone', 560, 150, 1);
    placeEnemy(world, 'asteroid', 1080, 480, 2);
    state.bullets.push({ x: 880, y: 200, vx: 0, vy: -720 });
    state.enemyBullets.push({ x: 880, y: 210, vx: -60, vy: 240 });
    state.enemyBullets.push({ x: 880, y: 210, vx: 60, vy: 240 });
    state.powerups.push({ kind: 'shield', x: 640, y: 380, vy: 0, phase: 0 });
    return { screen: SCREEN_PLAY, best: 3420 };
  }
  // Play scene: wave 3, score 1,250, 2 lives left, a busy mid-fight with
  // bullets in the air, a double-shot power-up, and a clear lane for the
  // cyan ship at the bottom centre.
  state.score = 1250;
  state.lives = 2;
  state.wave = 3;
  state.spawnQueue = ['drone', 'drone', 'weaver'];
  state.ship.x = 640;
  state.ship.y = 600;
  state.ship.doubleUntil = 999;
  placeEnemy(world, 'drone', 420, 190, 1);
  placeEnemy(world, 'drone', 860, 150, 1);
  placeEnemy(world, 'weaver', 700, 260, 1);
  placeEnemy(world, 'asteroid', 1020, 330, 2);
  placeEnemy(world, 'drone', 240, 300, 1);
  state.bullets.push({ x: 626, y: 540, vx: 0, vy: -720 });
  state.bullets.push({ x: 640, y: 520, vx: 0, vy: -720 });
  state.bullets.push({ x: 654, y: 540, vx: 0, vy: -720 });
  state.bullets.push({ x: 420, y: 220, vx: 0, vy: -720 });
  state.enemyBullets.push({ x: 860, y: 190, vx: -40, vy: 220 });
  state.powerups.push({ kind: 'double', x: 760, y: 420, vy: 0, phase: 0 });
  return { screen: SCREEN_PLAY, best: 1250 };
}
