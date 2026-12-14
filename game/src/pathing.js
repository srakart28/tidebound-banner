// Movement ranges (Dijkstra over terrain costs), attack ranges and line of sight.
import { COLS, ROWS, TERRAIN } from './config.js';
import { tileAt, unitAt } from './state.js';
import { key, manhattan } from './random.js';

export function moveRange(state, unit, budget = unit.move) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const open = [{ x: unit.x, y: unit.y, d: 0 }];
  while (open.length) {
    open.sort((a, b) => a.d - b.d);
    const cur = open.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = TERRAIN[tileAt(state, x, y)];
      if (t.blocks) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue; // cannot pass through foes
      const d = cur.d + t.cost;
      if (d > budget) continue;
      if (d < (dist.get(key(x, y)) ?? Infinity)) {
        dist.set(key(x, y), d); prev.set(key(x, y), key(cur.x, cur.y));
        open.push({ x, y, d });
      }
    }
  }
  // Tiles occupied by anyone (except self) are pass-through only, never a stop.
  for (const k of [...dist.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(state, x, y);
    if (occ && occ.id !== unit.id) dist.delete(k);
  }
  return { dist, prev };
}

export function pathTo(range, unit, x, y) {
  const path = [];
  let k = key(x, y);
  if (!range.dist.has(k)) return path;
  while (k !== key(unit.x, unit.y)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = range.prev.get(k);
    if (!k) break;
  }
  return path;
}

export function effectiveRange(state, unit) {
  const [lo, hi] = unit.range;
  const high = TERRAIN[tileAt(state, unit.x, unit.y)].high && hi > 1 ? 1 : 0;
  return [lo, hi + high];
}

export function hasLineOfSight(state, a, b) {
  // Bresenham; reef rock between the two tiles blocks the shot.
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - x), dy = Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 40; guard++) {
    if (x === b.x && y === b.y) return true;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if ((x !== b.x || y !== b.y) && TERRAIN[tileAt(state, x, y)].blocks) return false;
  }
  return true;
}

export function canHit(state, attacker, target, from = attacker) {
  if (!target.alive || attacker.side === target.side) return false;
  const [lo, hi] = effectiveRange(state, { ...attacker, x: from.x, y: from.y });
  const d = manhattan(from, target);
  if (d < lo || d > hi) return false;
  if (hi > 1 && !hasLineOfSight(state, from, target)) return false;
  return true;
}

export function attackTiles(state, unit, from = unit) {
  const [lo, hi] = effectiveRange(state, { ...unit, x: from.x, y: from.y });
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = manhattan(from, { x, y });
    if (d >= lo && d <= hi) tiles.push({ x, y });
  }
  return tiles;
}

export function targetsFrom(state, unit, from = unit) {
  return state.units.filter((u) => canHit(state, unit, u, from));
}
