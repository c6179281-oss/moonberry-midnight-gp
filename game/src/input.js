// Keyboard + touch input for Moonberry Midnight GP.
// Arrows / WASD drive, SPACE or SHIFT drifts (release for starlight boost),
// E / ENTER uses the held item, P pauses, M mutes, R restarts after the finish.

export const keys = { left: false, right: false, gas: false, brake: false, drift: false };

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift',
};

export function bindInput(handlers) {
  addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'KeyE' || e.code === 'Enter') handlers.useItemOrStart();
    if (e.code === 'KeyP' || e.code === 'Escape') handlers.pause();
    if (e.code === 'KeyM') handlers.mute();
    if (e.code === 'KeyR') handlers.restart();
    handlers.anyGesture();
  });
  addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = false; e.preventDefault(); }
  });
  const bindTouch = (id, key, tap) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => { e.preventDefault(); el.classList.add('on'); if (key) keys[key] = true; if (tap) tap(); handlers.anyGesture(); };
    const off = (e) => { e.preventDefault(); el.classList.remove('on'); if (key) keys[key] = false; };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  };
  bindTouch('t-left', 'left');
  bindTouch('t-right', 'right');
  bindTouch('t-gas', 'gas');
  bindTouch('t-brake', 'brake');
  bindTouch('t-drift', 'drift');
  bindTouch('t-item', null, () => handlers.useItemOrStart());
  document.getElementById('game').addEventListener('pointerdown', () => {
    handlers.anyGesture();
    handlers.canvasTap();
  });
}

export function clearKeys() {
  for (const k of Object.keys(keys)) keys[k] = false;
}
