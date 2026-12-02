// Every tuning number and colour for Nova Drift, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Lives the pilot starts with. */
export const START_LIVES = 3;

/** Ship movement, in field pixels per second. */
export const SHIP_SPEED = 520;
/** Seconds of invulnerability after a hit. */
export const INVULN_TIME = 2.0;
/** Seconds a power-up lasts. */
export const POWERUP_TIME = 8;

/** Enemy kinds. score: points for a kill. hp: hits to kill. */
export const ENEMIES = {
  drone: { name: 'Drone', score: 100, hp: 1, speed: 110, radius: 22, color: '#ff2e88' },
  asteroid: { name: 'Asteroid', score: 50, hp: 2, speed: 80, radius: 30, color: '#ffb347' },
  weaver: { name: 'Weaver', score: 150, hp: 1, speed: 170, radius: 18, color: '#c44dff' },
  gunner: { name: 'Gunner', score: 200, hp: 3, speed: 70, radius: 26, color: '#ff5c5c' },
};

/** Bonus points for clearing a wave. */
export const WAVE_BONUS = 250;
/** Chance a kill drops a power-up. */
export const POWERUP_CHANCE = 0.14;

/** Power-up kinds: S shield, D double shot, R rapid fire. */
export const POWERUPS = {
  shield: { letter: 'S', color: '#37e6a0', label: 'SHIELD' },
  double: { letter: 'D', color: '#37c8ff', label: 'DOUBLE SHOT' },
  rapid: { letter: 'R', color: '#ffe14d', label: 'RAPID FIRE' },
};
export const POWERUP_KEYS = ['shield', 'double', 'rapid'];

export const PALETTE = {
  space: '#050818',
  spaceDeep: '#0a1030',
  nebula1: '#1b2a6b',
  nebula2: '#4b1e63',
  star: '#e8f4ff',
  player: '#22e6ff',
  playerDark: '#0e9db8',
  enemy: '#ff2e88',
  fire: '#ffb347',
  bullet: '#7df9ff',
  panel: '#0d1330',
  panelEdge: '#2b3a7a',
  text: '#eaf6ff',
  muted: '#8fa3c8',
  gold: '#ffe14d',
  green: '#37e6a0',
  danger: '#ff4d6d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-drift.best-score';
