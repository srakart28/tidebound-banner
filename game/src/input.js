// Mouse + keyboard mapping: canvas pixels to board tiles, keys to actions.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS } from './config.js';

export function tileFromEvent(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const px = (ev.clientX - r.left) * (canvas.width / r.width);
  const py = (ev.clientY - r.top) * (canvas.height / r.height);
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  return {
    px, py,
    tile: x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null,
  };
}
export function buttonAt(buttons, px, py) {
  return (buttons || []).find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
}
export const KEY_ACTIONS = {
  Enter: 'confirm', ' ': 'wait', Escape: 'cancel', Tab: 'next',
  1: 'attack', 2: 'ability', 3: 'mend', m: 'mute', M: 'mute', r: 'restart', R: 'restart',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
};
