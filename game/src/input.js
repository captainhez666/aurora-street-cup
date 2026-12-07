// Keyboard and mouse, read as one state each frame. The game uses arrows or
// WASD to move, Shift to sprint, J / Z to pass, K / X / Space to shoot,
// P to pause, R to restart, M to mute. A mouse click passes toward the click.
export const ACTION_PASS = 'pass';
export const ACTION_SHOOT = 'shoot';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';
export const ACTION_CONFIRM = 'confirm';

const KEY_ACTIONS = {
  KeyJ: ACTION_PASS,
  KeyZ: ACTION_PASS,
  KeyK: ACTION_SHOOT,
  KeyX: ACTION_SHOOT,
  Space: ACTION_SHOOT,
  KeyP: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
  Enter: ACTION_CONFIRM,
};

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let sprint = false;

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    down.add(event.code);
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => {
    down.clear();
    pressed.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toLocal(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLocal(event);
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
    event.preventDefault();
  });

  return {
    // Movement direction this frame, normalised, plus whether sprint is held.
    move() {
      let x = 0;
      let y = 0;
      for (const code of down) {
        const d = MOVE_KEYS[code];
        if (d) {
          x += d[0];
          y += d[1];
        }
      }
      const len = Math.hypot(x, y);
      sprint = down.has('ShiftLeft') || down.has('ShiftRight');
      if (len === 0) return { x: 0, y: 0, sprint };
      return { x: x / len, y: y / len, sprint };
    },
    // Actions pressed since the last frame; each fires once.
    actions() {
      const found = [];
      for (const code of pressed) {
        const a = KEY_ACTIONS[code];
        if (a) found.push(a);
      }
      pressed.clear();
      if (mouse.clicked) found.push(ACTION_PASS);
      // The click flag is left for consumeClick(): it clears it once the
      // pass has read where the click was.
      return found;
    },
    // Where the last mouse click was, in canvas pixels (for pass aiming).
    clickPoint() {
      return { x: mouse.clickX, y: mouse.clickY };
    },
    // The click point, but only once per click: null when no click happened
    // since the last call, so a stale click never re-aims a later pass.
    consumeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    mousePoint() {
      return { x: mouse.x, y: mouse.y };
    },
    has(action) {
      return pressed.has(action);
    },
  };
}
