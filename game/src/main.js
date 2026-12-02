// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the starfield and spawns. ?shot=start|play|wave|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_GAME_OVER, EVENT_HIT, EVENT_KILL, EVENT_POWERUP,
  EVENT_WAVE_CLEAR,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import {
  createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
// Debug hook for automated play-tests: the live game state.
window.__arcade = world.state;
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { x: 0, y: 0, inside: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (px, py) => renderer.toField(px, py));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let prevBullets = 0;
  const clickQueue = [];

  canvas.addEventListener('pointerdown', (event) => {
    sound.unlock();
    clickQueue.push(input.readPointer(event));
  });

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    prevBullets = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Arrows or drag to fly, Space or click to fire.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    sound.over();
    announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
  }

  function handleClick() {
    while (clickQueue.length > 0) {
      const point = clickQueue.shift();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        if (hitTest(point.x, point.y)) startGame();
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = world.step(STEP, { ...input.held, mouse: input.mouse });
        if (world.state.bullets.length > prevBullets) sound.shoot();
        prevBullets = world.state.bullets.length;
        if (events & EVENT_KILL) sound.kill();
        if (events & EVENT_HIT) sound.hit();
        if (events & EVENT_POWERUP) sound.powerup();
        if (events & EVENT_WAVE_CLEAR) sound.wave();
        if (events & EVENT_GAME_OVER) endGame();
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
      // The title starfield still drifts, but nothing else advances: the
      // ship must not take hits before the run starts.
      if (screen === SCREEN_TITLE) {
        for (const s of world.state.stars) {
          s.y += s.speed * STEP;
          s.twinkle += STEP * 2;
          if (s.y > 720) { s.y = -2; s.x = Math.random() * 1280; }
        }
      }
    }
    renderer.draw(world.state, screen, best, input.pointer);
  }

  // Leaving the tab pauses a running game rather than letting a wave pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Nova Drift. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
