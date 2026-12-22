// Input: WASD / arrow keys to drive, SHIFT to drift, SPACE to use the held
// item, P/ESC pause, R restart. Mouse works too: hold on the canvas and the
// kart steers toward the pointer and accelerates; buttons are clickable.

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const state = { pointerDown: false, pointerX: 0, pointerY: 0, itemPressed: false };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === ' ' && !keys.has(' ')) state.itemPressed = true;
    if ((key === 'p' || key === 'escape') && !event.repeat) hooks.onPause();
    if (key === 'r' && !event.repeat) hooks.onRestart();
    if (key === 'enter' && !event.repeat) hooks.onConfirm();
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    state.pointerDown = true; state.pointerX = event.clientX; state.pointerY = event.clientY;
    hooks.onFirstGesture();
  });
  window.addEventListener('pointermove', (event) => { state.pointerX = event.clientX; state.pointerY = event.clientY; });
  window.addEventListener('pointerup', () => { state.pointerDown = false; });

  // Current driving control for the player kart. cameraAngle is unused (the
  // world is north-up) but pointer steering needs the kart's screen heading.
  function playerControl(kartScreenAngle) {
    let throttle = 0, steer = 0;
    if (keys.has('w') || keys.has('arrowup')) throttle += 1;
    if (keys.has('s') || keys.has('arrowdown')) throttle -= 1;
    if (keys.has('a') || keys.has('arrowleft')) steer -= 1;
    if (keys.has('d') || keys.has('arrowright')) steer += 1;
    const drift = keys.has('shift');
    if (state.pointerDown && throttle === 0 && steer === 0) {
      const dx = state.pointerX - window.innerWidth / 2;
      const dy = state.pointerY - window.innerHeight / 2;
      let delta = Math.atan2(dy, dx) - kartScreenAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, delta * 1.8));
      throttle = Math.abs(delta) > 2.4 ? -0.6 : 1;
    }
    const useItem = state.itemPressed;
    state.itemPressed = false;
    return { throttle, steer, drift: drift || (state.pointerDown && Math.abs(steer) > 0.85), useItem };
  }
  return { playerControl, keys };
}
