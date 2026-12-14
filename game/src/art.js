// Vector art: terrain tiles and distinct unit silhouettes, drawn on canvas. No assets.
import { TILE, PALETTE } from './config.js';
import { CLASSES } from './units.js';

function seededRand(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => { a ^= a << 13; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
}

export function drawTile(ctx, ch, px, py, x, y) {
  const r = seededRand(x * 31 + y * 57 + 7);
  const base = { '.': '#cbb27e', ',': '#7fae6d', F: '#4d8a5f', H: '#b08d5a', '~': '#3f8ea6', '#': '#6b7683', B: '#a98a5b' }[ch] || '#888';
  ctx.fillStyle = base; ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(px, py, TILE, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(px, py + TILE - 5, TILE, 5);
  if (ch === '.') { // causeway stones
    ctx.strokeStyle = 'rgba(90,70,40,0.35)'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.beginPath(); ctx.moveTo(px + TILE / 2, py + 3); ctx.lineTo(px + TILE / 2, py + TILE - 3); ctx.stroke();
  } else if (ch === ',') {
    ctx.strokeStyle = 'rgba(40,90,40,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const gx = px + 8 + r() * 48, gy = py + 14 + r() * 42;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 10); ctx.stroke();
    }
  } else if (ch === 'F') { // kelpwood trees
    for (const [ox, oy, s] of [[20, 40, 1], [44, 34, 0.8], [32, 50, 0.65]]) {
      ctx.fillStyle = '#5a4030'; ctx.fillRect(px + ox - 3, py + oy, 6, 12 * s);
      ctx.fillStyle = '#1f5c40';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 34 * s);
      ctx.lineTo(px + ox - 16 * s, py + oy + 4); ctx.lineTo(px + ox + 16 * s, py + oy + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2e7d57';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 34 * s);
      ctx.lineTo(px + ox - 9 * s, py + oy - 6 * s); ctx.lineTo(px + ox + 9 * s, py + oy - 6 * s); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'H') { // high reef
    ctx.fillStyle = '#c4a06c';
    ctx.beginPath(); ctx.moveTo(px + 6, py + 54); ctx.lineTo(px + 32, py + 12); ctx.lineTo(px + 58, py + 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e6cf9e';
    ctx.beginPath(); ctx.moveTo(px + 32, py + 12); ctx.lineTo(px + 44, py + 34); ctx.lineTo(px + 32, py + 40); ctx.lineTo(px + 22, py + 30); ctx.closePath(); ctx.fill();
  } else if (ch === '~') { // shallows
    ctx.strokeStyle = 'rgba(220,245,255,0.65)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 18 + r() * 6;
      ctx.beginPath();
      for (let wx = 0; wx <= TILE; wx += 8) ctx.lineTo(px + wx, wy + Math.sin(wx / 9 + i) * 3);
      ctx.stroke();
    }
  } else if (ch === '#') { // reef rock
    ctx.fillStyle = '#525d69';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 58); ctx.lineTo(px + 18, py + 18); ctx.lineTo(px + 38, py + 8);
    ctx.lineTo(px + 56, py + 30); ctx.lineTo(px + 58, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c8896';
    ctx.beginPath(); ctx.moveTo(px + 18, py + 18); ctx.lineTo(px + 38, py + 8); ctx.lineTo(px + 42, py + 34); ctx.lineTo(px + 26, py + 40); ctx.closePath(); ctx.fill();
  } else if (ch === 'B') { // banner stone
    ctx.fillStyle = '#8a6f45'; ctx.fillRect(px + 8, py + 44, 48, 14);
    ctx.fillStyle = '#6d5636'; ctx.fillRect(px + 14, py + 36, 36, 10);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px + 32, py + 32, 15, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(13,22,34,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, t = 0) {
  const cls = CLASSES[unit.cls];
  const bob = Math.sin(t / 420 + unit.id * 1.7) * 1.6;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(scale, scale);
  // shadow + team ring
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? '#7cc4ff' : '#ff8a76'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 24, 18, 7, 0, 0, Math.PI * 2); ctx.stroke();
  const body = cls.color, dark = shade(cls.color);
  const glyph = cls.glyph;
  // cloak / torso silhouette per class
  ctx.fillStyle = body;
  ctx.beginPath();
  if (glyph === 'brute' || glyph === 'captain') {
    ctx.moveTo(-17, 24); ctx.lineTo(-14, -8); ctx.lineTo(14, -8); ctx.lineTo(17, 24); ctx.closePath();
  } else if (glyph === 'staff' || glyph === 'acolyte') {
    ctx.moveTo(-12, 24); ctx.lineTo(-6, -12); ctx.lineTo(6, -12); ctx.lineTo(13, 24); ctx.closePath();
  } else {
    ctx.moveTo(-11, 24); ctx.lineTo(-8, -10); ctx.lineTo(8, -10); ctx.lineTo(11, 24); ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = dark; ctx.fillRect(-11, 8, 22, 5); // belt
  // head + headgear
  ctx.fillStyle = unit.side === 'hero' ? '#f0c8a0' : '#b9c4bd';
  ctx.beginPath(); ctx.arc(0, -17, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  if (glyph === 'spear') { ctx.fillRect(-9, -24, 18, 6); ctx.fillRect(-2, -30, 4, 7); } // helm crest
  else if (glyph === 'bow' || glyph === 'hooks') { ctx.beginPath(); ctx.arc(0, -19, 9, Math.PI, 0); ctx.fill(); } // hood
  else if (glyph === 'staff') { ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(0, -34); ctx.lineTo(10, -20); ctx.closePath(); ctx.fill(); } // tall hat
  else if (glyph === 'captain') { ctx.fillRect(-10, -26, 20, 7); ctx.fillRect(-13, -20, 26, 3); } // captain hat
  else if (glyph === 'spitter') { ctx.beginPath(); ctx.arc(0, -18, 10, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); }
  else if (glyph === 'acolyte') { ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(0, -30); ctx.lineTo(9, -18); ctx.closePath(); ctx.fill(); }
  // eyes for foes
  if (unit.side === 'foe') {
    ctx.fillStyle = '#ffd34e';
    ctx.fillRect(-5, -19, 3, 3); ctx.fillRect(2, -19, 3, 3);
  }
  // weapon, the class tell
  ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  if (glyph === 'spear' || glyph === 'captain') {
    ctx.moveTo(13, 22); ctx.lineTo(17, -30); ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(17, -38); ctx.lineTo(12, -28); ctx.lineTo(22, -28); ctx.closePath(); ctx.fill();
    if (glyph === 'captain') { // torn standard on the pike
      ctx.fillStyle = '#8e2f4f'; ctx.fillRect(17, -36, 20, 13);
      ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 10px Georgia'; ctx.fillText('☾', 22, -25);
    }
    // shield
    ctx.fillStyle = dark; ctx.beginPath();
    ctx.moveTo(-20, -6); ctx.lineTo(-9, -6); ctx.lineTo(-9, 12); ctx.lineTo(-14.5, 19); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
  } else if (glyph === 'bow') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(14, -4, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(19, -20); ctx.lineTo(19, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(24, -4); ctx.stroke();
  } else if (glyph === 'staff') {
    ctx.strokeStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(13, 24); ctx.lineTo(15, -26); ctx.stroke();
    ctx.fillStyle = '#bff3ff'; ctx.beginPath(); ctx.arc(15, -30, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38b6c9'; ctx.lineWidth = 2; ctx.stroke();
  } else if (glyph === 'hooks') {
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-24, -8, -18, -18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 2); ctx.quadraticCurveTo(24, -8, 18, -18); ctx.stroke();
  } else if (glyph === 'husk') {
    ctx.beginPath(); ctx.moveTo(11, 4); ctx.lineTo(24, -14); ctx.stroke();
  } else if (glyph === 'spitter') {
    ctx.fillStyle = '#b48ce8'; ctx.beginPath(); ctx.arc(13, -6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9c4ff'; ctx.beginPath(); ctx.arc(11, -9, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === 'brute') {
    ctx.strokeStyle = '#9aa6b2'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(26, 16); ctx.stroke();
    ctx.beginPath(); ctx.arc(27, 18, 6, 0.4, 2.8); ctx.stroke();
  } else if (glyph === 'acolyte') {
    ctx.strokeStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(13, 20); ctx.lineTo(15, -24); ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(9, -24); ctx.lineTo(21, -24); ctx.lineTo(18, -14); ctx.lineTo(12, -14); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * 0.55));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
