// Keyboard + mouse input. One job: read keys and clicks, expose actions.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null; // {x, y} in logical canvas coords, consumed by main
  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === 'Enter' || e.key === ' ') actions |= ACTION_CONFIRM;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') actions |= ACTION_PAUSE;
    if (e.key === 'm' || e.key === 'M') actions |= ACTION_MUTE;
  };
  const up = (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const onClick = (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = 1280 / r.width, sy = 480 / r.height;
    click = { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', onClick);
  function held(...names) { return names.some((n) => keys.has(n)); }
  return {
    takeActions() { const a = actions; actions = 0; return a; },
    takeClick() { const c = click; click = null; return c; },
    // -1 left, +1 right, 0 still
    direction() {
      if (held('ArrowLeft', 'a')) return -1;
      if (held('ArrowRight', 'd')) return 1;
      return 0;
    },
    jumpHeld() { return held('ArrowUp', 'w', ' '); },
    downHeld() { return held('ArrowDown', 's'); },
    anyKey() { return keys.size > 0; },
  };
}
