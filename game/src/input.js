// Keyboard and mouse for Lullock. Left and right turn the wheel, slowly;
// dragging the wheel turns it with the pointer; Space or a click confirms
// and starts. Nothing here is fast: holding a key turns at the wheel's own
// gentle pace, set in config.js.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

export function createInput(canvas) {
  const keys = new Set();
  let pointerDown = false;
  let pointerAngle = null;
  let actions = 0;

  function wheelPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  /** Wheel angle (radians) of a pointer position around the wheel centre. */
  function angleOf(point) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 60;
    return Math.atan2(point.y - cy, point.x - cx);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    pointerAngle = angleOf(wheelPoint(event));
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointerDown) pointerAngle = angleOf(wheelPoint(event));
  });
  canvas.addEventListener('pointerup', () => {
    pointerDown = false;
    pointerAngle = null;
  });
  canvas.addEventListener('pointercancel', () => {
    pointerDown = false;
    pointerAngle = null;
  });

  function direction() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  /** A wheel angle the pointer is dragging toward, or null. */
  function dragAngle() {
    return pointerDown ? pointerAngle : null;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { direction, dragAngle, takeActions };
}
