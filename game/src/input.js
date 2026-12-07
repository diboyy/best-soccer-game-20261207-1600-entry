// Riverside Derby — input.js
// Keyboard and mouse, turned into one small state object the world reads.
// Pass and shoot are edge-triggered (one press, one action); movement keys
// are held. One clear job: input.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passPressed: false, // consumed by the loop once it fires
    shootPressed: false,
    startPressed: false,
    restartPressed: false,
    onPick: null, // set by main.js: called with the clicked canvas point
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  window.addEventListener('keydown', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) {
      input[mapped] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyX' && !e.repeat) input.passPressed = true;
    if (e.code === 'Space' && !e.repeat) { input.shootPressed = true; e.preventDefault(); }
    if (e.code === 'Enter' && !e.repeat) input.startPressed = true;
    if (e.code === 'KeyR' && !e.repeat) input.restartPressed = true;
    if (e.code === 'KeyM' && !e.repeat) input.mutePressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (!input.onPick) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.onPick(x, y);
  });

  return input;
}
