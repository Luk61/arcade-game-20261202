// Keyboard and pointer input. Held keys are read every frame; one-shot
// presses (start, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted
// twice. Pointer position is kept in logical field pixels; holding the
// mouse button steers the ship and fires.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MOVE = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function createInput(canvas, toField) {
  let actions = 0;
  const held = { left: false, right: false, up: false, down: false, fire: false };
  const pointer = { x: 0, y: 0, inside: false };
  const mouse = { x: 0, y: 0, down: false };

  function readPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const point = toField(event.clientX - rect.left, event.clientY - rect.top);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    mouse.x = point.x;
    mouse.y = point.y;
    return point;
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      held.fire = true;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MOVE[event.code]) {
      held[MOVE[event.code]] = true;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') held.fire = false;
    else if (MOVE[event.code]) held[MOVE[event.code]] = false;
  });
  canvas.addEventListener('pointermove', readPointer);
  canvas.addEventListener('pointerdown', (event) => {
    readPointer(event);
    mouse.down = true;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });

  return {
    held,
    pointer,
    mouse,
    readPointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
