// Willow Creek Farm — keyboard and mouse input. The game never reads keys
// directly elsewhere: this module turns events into intents the main loop
// acts on, and tracks the hovered plot for the renderer.
import { FARM_X, FARM_Y, TILE, FARM_COLS } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    hoverTile: null,
    click: null, // {x, y} in canvas pixels, consumed by the main loop
    onKey: null, // (code) => void, for single-press actions
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.keys.add(event.code);
      if (input.onKey) input.onKey(event.code);
    }
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    const col = Math.floor((pos.x - FARM_X) / TILE);
    const row = Math.floor((pos.y - FARM_Y) / TILE);
    input.hoverTile = col >= 0 && col < FARM_COLS && row >= 0 && row < 12 ? { col, row } : null;
    input.mouse = pos;
  });
  canvas.addEventListener('click', (event) => {
    input.click = canvasPos(event);
  });
  return input;
}

/** The four movement directions currently held, as a unit-ish vector. */
export function moveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
  if (dx !== 0 && dy !== 0) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
  return { dx, dy };
}

export function tileAtPixel(x, y) {
  const col = Math.floor((x - FARM_X) / TILE);
  const row = Math.floor((y - FARM_Y) / TILE);
  if (col < 0 || col >= FARM_COLS || row < 0 || row >= 12) return null;
  return { col, row };
}
