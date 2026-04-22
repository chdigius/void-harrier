/**
 * Global input module.
 *
 * In-play inputs are read as held state (isLeftPressed, isRightPressed,
 * isFirePressed). Overlay start/retry is edge-triggered via
 * consumeOverlayPress, which returns true once per fresh press.
 */

const keys = new Set();
let mouseDown = false;
let overlayPressed = false;

function onKeyDown(e) {
  keys.add(e.code);
  // Overlay dismiss fires on a fresh press only (ignore auto-repeat).
  if (!e.repeat && (e.code === 'Enter' || e.code === 'Space')) {
    overlayPressed = true;
  }
}

function onKeyUp(e) {
  keys.delete(e.code);
}

function onMouseDown() {
  mouseDown = true;
  overlayPressed = true;
}

function onMouseUp() {
  mouseDown = false;
}

function onBlur() {
  keys.clear();
  mouseDown = false;
}

export function initInput() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);
}

export function disposeInput() {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('mousedown', onMouseDown);
  window.removeEventListener('mouseup', onMouseUp);
  window.removeEventListener('blur', onBlur);
  keys.clear();
  mouseDown = false;
  overlayPressed = false;
}

export function isLeftPressed() {
  return keys.has('KeyA') || keys.has('ArrowLeft');
}

export function isRightPressed() {
  return keys.has('KeyD') || keys.has('ArrowRight');
}

export function isFirePressed() {
  return keys.has('Space') || mouseDown;
}

/**
 * Returns true if the user pressed Enter, Space, or clicked since the
 * last call, then clears the flag. Used to dismiss overlays.
 */
export function consumeOverlayPress() {
  const pressed = overlayPressed;
  overlayPressed = false;
  return pressed;
}
