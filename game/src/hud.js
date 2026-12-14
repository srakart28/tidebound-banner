// HUD panels: turn-order bar, unit card, damage preview, action buttons, combat log.
import { PALETTE, TERRAIN, W } from './config.js';
import { classOf } from './units.js';
import { activeUnit, unitById } from './state.js';
import { previewAttack } from './combat.js';
import { drawUnitFigure } from './art.js';

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.fillText(title, x + 14, y + 24);
  }
}
export function wrap(ctx, text, x, y, maxW, lh = 17) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, yy); yy += lh; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lh;
}
export function hpBar(ctx, x, y, w, unit, h = 9) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? '#57c96b' : '#e05a4a';
  if (frac < 0.3) ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x + 1, y + 1, (w - 2) * frac, h - 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
}

export function drawTurnOrder(ctx, state, t) {
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER', 36, 82);
  const order = [state.activeId, ...state.queue.slice(1)].filter(Boolean);
  let x = 138;
  order.slice(0, 12).forEach((id, i) => {
    const u = unitById(state, id);
    if (!u || !u.alive) return;
    const w = i === 0 ? 98 : 74;
    ctx.fillStyle = i === 0 ? 'rgba(242,193,78,0.92)' : 'rgba(13,26,40,0.88)';
    ctx.strokeStyle = u.side === 'hero' ? '#7cc4ff' : '#ff8a76'; ctx.lineWidth = i === 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, 58, w, 50, 9); ctx.fill(); ctx.stroke();
    drawUnitFigure(ctx, u, x + 19, 76, 0.5, t);
    ctx.fillStyle = i === 0 ? '#231a05' : PALETTE.paper;
    ctx.font = 'bold 10.5px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText((i === 0 ? '▶ ' : '') + u.name.split(' ')[0].slice(0, 7), x + 34, 78);
    ctx.font = '11px Georgia, serif';
    ctx.fillText(`${u.hp} HP`, x + 34, 94);
    x += w + 7;
  });
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.foam; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Round ${state.round} · Par ${state.mission.par}`, W - 36, 82);
  ctx.textAlign = 'left';
}

export function drawSidePanel(ctx, state, view, t) {
  const x = 824, w = 420;
  panel(ctx, x, 118, w, 512);
  const active = activeUnit(state);
  const focus = unitById(state, state.previewId) || active;
  let y = 118;
  if (focus) {
    const c = classOf(focus);
    drawUnitFigure(ctx, focus, x + 52, y + 58, 1.15, t);
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(focus.name, x + 96, y + 44);
    ctx.fillStyle = focus.side === 'hero' ? '#7cc4ff' : '#ff8a76';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`${c.name}${focus.boss ? ' · BOSS' : ''} · Lv ${focus.level}`, x + 96, y + 66);
    ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif';
    ctx.fillText(`${c.weapon} · Range ${focus.range[0]}–${focus.range[1]} · Move ${focus.move} · Speed ${focus.speed}`, x + 96, y + 88);
    hpBar(ctx, x + 96, y + 98, 290, focus, 13);
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`HP ${focus.hp}/${focus.maxHp}   ATK ${focus.atk}   DEF ${focus.def + (focus.guard || 0)}`, x + 96, y + 132);
    y += 148;
    ctx.fillStyle = PALETTE.muted; ctx.font = 'italic 14px Georgia, serif';
    y = wrap(ctx, c.blurb, x + 16, y, w - 32, 18) + 4;
  }
  // Damage preview when a target is hovered / chosen.
  const target = unitById(state, state.previewId);
  if (active && target && target.side !== active.side && target.alive) {
    const p = previewAttack(state, active, target);
    panel(ctx, x + 12, y, w - 24, 112, '⚔ DAMAGE PREVIEW');
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(`${active.name.split(' ')[0]} → ${target.name}`, x + 26, y + 52);
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${p.hit}% to hit · ${p.dmg} dmg · ${p.crit}% crit (${p.critDmg})${p.kills ? ' · KILLS' : ''}`, x + 26, y + 78);
    ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif';
    const why = [...p.notes, p.counter ? `Counter: ${p.counter.dmg} dmg at ${p.counter.hit}%` : 'No counterattack'].join(' · ');
    wrap(ctx, why, x + 26, y + 94, w - 52, 15);
    y += 122;
  } else if (active && active.side === 'hero') {
    const c = classOf(active);
    panel(ctx, x + 12, y, w - 24, 84, '✦ ABILITY');
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${c.ability.name}${active.cd > 0 ? ` (ready in ${active.cd})` : ' — ready'}`, x + 26, y + 50);
    ctx.fillStyle = PALETTE.muted; ctx.font = '14px Georgia, serif';
    wrap(ctx, c.ability.desc, x + 26, y + 72, w - 52, 17);
    y += 94;
  }
  // Action buttons (hero activation only); hitboxes recorded for input.
  view.buttons = [];
  if (active && active.side === 'hero' && !state.over && !view.animating) {
    const c = classOf(active);
    const defs = [
      ['attack', '⚔ Attack', state.mode === 'attack'],
      ['ability', `✦ ${c.ability.name}`, state.mode === 'ability'],
      ...(active.cls === 'tidecaller' ? [['mend', '✚ Mend', state.mode === 'mend']] : []),
      ['undo', '↩ Undo', false],
      ['wait', '⏭ Wait', false],
    ];
    const bw = Math.floor((w - 24 - (defs.length - 1) * 7) / defs.length);
    let bx = x + 12;
    for (const [id, label, on] of defs) {
      ctx.fillStyle = on ? PALETTE.gold : 'rgba(38,70,100,0.95)';
      ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(bx, y, bw, 38, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#231a05' : PALETTE.paper;
      ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(label, bx + bw / 2, y + 24); ctx.textAlign = 'left';
      view.buttons.push({ id, x: bx, y, w: bw, h: 38 });
      bx += bw + 7;
    }
    y += 52;
  }
  // Terrain under cursor + legend line.
  const ch = state.grid[state.cursor.y]?.[state.cursor.x] || '.';
  const terr = TERRAIN[ch];
  ctx.fillStyle = PALETTE.foam; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`▦ ${terr.name}: ${terr.note}`, x + 16, 472);
  // Combat log, newest last, always explains misses.
  const logY = 486;
  panel(ctx, x + 12, logY, w - 24, 132, '✎ COMBAT LOG');
  ctx.font = '13.5px Georgia, serif';
  let ly = logY + 46;
  for (const line of state.log.slice(-5)) {
    ctx.fillStyle = line.includes('MISS') ? '#ffb59a' : line.startsWith('—') ? PALETTE.gold : PALETTE.foam;
    ly = wrap(ctx, line, x + 24, ly, w - 48, 16);
    if (ly > logY + 126) break;
  }
}
