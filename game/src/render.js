// Every screen: title, campaign map, the battle board with overlays, endings.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, PALETTE, W, H } from './config.js';
import { drawTile, drawUnitFigure } from './art.js';
import { drawTurnOrder, drawSidePanel, panel, wrap, hpBar } from './hud.js';
import { moveRange, attackTiles, targetsFrom } from './pathing.js';
import { activeUnit, unitById } from './state.js';
import { MISSIONS } from './missions.js';
import { CLASSES } from './units.js';
import { key } from './random.js';

export function tileCenter(x, y) {
  return { cx: BOARD_X + x * TILE + TILE / 2, cy: BOARD_Y + y * TILE + TILE / 2 };
}

function backdrop(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d2236'); g.addColorStop(0.55, '#143a52'); g.addColorStop(1, '#0a1a2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(160,220,230,0.13)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, 668 + i * 8 + Math.sin(x / 90 + t / 900 + i) * 4);
    ctx.stroke();
  }
}

function header(ctx, state) {
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 27px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('⚑ TIDEBOUND BANNER', 36, 40);
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(state.mission.title, 430, 40);
  ctx.fillStyle = PALETTE.foam; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`Objective: ${state.mission.objective}`, W - 36, 40);
  ctx.textAlign = 'left';
}

export function drawBattle(ctx, state, view, t) {
  backdrop(ctx, t);
  header(ctx, state);
  drawTurnOrder(ctx, state, t);
  const active = activeUnit(state);
  // Board frame
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.roundRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 14); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTile(ctx, state.grid[y][x], BOARD_X + x * TILE, BOARD_Y + y * TILE, x, y);
  }
  // Overlays: move (blue), attack range (red), ability/mend (violet/green).
  if (active && active.side === 'hero' && !state.over) {
    if (state.mode === 'move' && !active.moved) {
      const { dist } = moveRange(state, active, active.dashBudget || active.move);
      for (const k of dist.keys()) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillStyle = PALETTE.move;
        ctx.fillRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = 'rgba(170,220,255,0.8)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
    if ((state.mode === 'attack' || state.mode === 'ability') && !active.moved) {
      // Faint blue under the red: moves AND ranges readable in one glance.
      const { dist } = moveRange(state, active, active.dashBudget || active.move);
      for (const k of dist.keys()) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillStyle = 'rgba(80,170,255,0.30)';
        ctx.fillRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
    if (state.mode === 'attack' || state.mode === 'ability') {
      const probe = state.mode === 'ability' && active.cls === 'longbow'
        ? { ...active, range: [2, 4] } : active;
      for (const { x, y } of attackTiles(state, probe)) {
        ctx.fillStyle = state.mode === 'attack' ? PALETTE.range : 'rgba(180,120,255,0.38)';
        ctx.fillRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
      }
      // Crosshair on every foe actually hittable from here.
      for (const foe of targetsFrom(state, active)) {
        const { cx, cy } = tileCenter(foe.x, foe.y);
        ctx.strokeStyle = '#ff5a46'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy - 4, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy - 4); ctx.lineTo(cx - 20, cy - 4);
        ctx.moveTo(cx + 20, cy - 4); ctx.lineTo(cx + 32, cy - 4);
        ctx.moveTo(cx, cy - 36); ctx.lineTo(cx, cy - 24);
        ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy + 28); ctx.stroke();
      }
    }
    if (state.mode === 'mend') {
      for (const u of state.units.filter((u) => u.alive && u.side === 'hero')) {
        ctx.fillStyle = PALETTE.heal;
        ctx.fillRect(BOARD_X + u.x * TILE + 3, BOARD_Y + u.y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
    if (view.aoeTile) { // Volley footprint under the cursor
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = view.aoeTile.x + dx, y = view.aoeTile.y + dy;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        ctx.fillStyle = 'rgba(255,190,60,0.45)';
        ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      }
    }
  }
  // Cursor + active marker
  const cur = tileCenter(state.cursor.x, state.cursor.y);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.strokeRect(BOARD_X + state.cursor.x * TILE + 2, BOARD_Y + state.cursor.y * TILE + 2, TILE - 4, TILE - 4);
  if (active && active.alive) {
    const { cx } = tileCenter(active.x, active.y);
    const bounce = Math.sin(t / 220) * 4;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(cx - 10, BOARD_Y + active.y * TILE - 16 + bounce);
    ctx.lineTo(cx + 10, BOARD_Y + active.y * TILE - 16 + bounce);
    ctx.lineTo(cx, BOARD_Y + active.y * TILE - 4 + bounce); ctx.closePath(); ctx.fill();
  }
  // Units, back row first.
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const pos = view.animPos?.get(u.id);
    const { cx, cy } = pos || tileCenter(u.x, u.y);
    if (u.guard > 0) {
      ctx.strokeStyle = 'rgba(124,196,255,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 30, Math.PI * 0.75, Math.PI * 1.65); ctx.stroke();
    }
    drawUnitFigure(ctx, u, cx, cy - 2, u.boss ? 1.22 : 1, t);
    hpBar(ctx, cx - 24, cy + 27, 48, u, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.roundRect(cx - 30, cy - 46, 60, 15, 4); ctx.fill();
    ctx.fillStyle = u.side === 'hero' ? '#bfe0ff' : '#ffc4b8';
    ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`${u.name.split(' ')[0]} ${u.hp}`, cx, cy - 35);
    ctx.textAlign = 'left';
  }
  // Floating combat text.
  for (const f of state.floats) {
    const { cx, cy } = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 90);
    ctx.fillStyle = f.color; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, cx, cy - 44 - f.t * 0.55);
    ctx.fillText(f.text, cx, cy - 44 - f.t * 0.55);
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
  drawSidePanel(ctx, state, view, t);
  // Bottom hint bar
  ctx.fillStyle = PALETTE.muted; ctx.font = '15px Georgia, serif';
  const hint = state.over ? 'Click or press Enter to continue'
    : active?.side === 'hero'
      ? 'Click blue tile to move · red foe to attack · hover a foe for the damage preview · Arrows+Enter work too · Esc cancels · M mutes'
      : 'The tide is taking its turn…';
  ctx.fillText(hint, 36, 682);
  if (state.over) drawEndOverlay(ctx, state, view);
}

function drawEndOverlay(ctx, state, view) {
  ctx.fillStyle = 'rgba(6,14,24,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 190, 600, 330);
  const win = state.over === 'victory';
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? PALETTE.gold : '#ff8a76';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(win ? '⚑ VICTORY' : '☾ DEFEAT', W / 2, 282);
  ctx.fillStyle = PALETTE.paper; ctx.font = '19px Georgia, serif';
  wrap(ctx, state.log[state.log.length - 1] || '', 400, 326, 480, 24);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = PALETTE.foam;
  const heroesLeft = state.units.filter((u) => u.side === 'hero' && u.alive).length;
  ctx.fillText(`Rounds ${state.round} (par ${state.mission.par}) · Keepers standing ${heroesLeft}/4 · Kills ${state.campaign.kills}`, W / 2, 404);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(win
    ? (state.missionIdx >= 2 ? 'Click / Enter — see your grade' : 'Click / Enter — next mission (party mends 45%)')
    : 'Click / Enter — retry the mission', W / 2, 462);
  ctx.textAlign = 'left';
  view.buttons = [{ id: 'continue', x: 340, y: 190, w: 600, h: 330 }];
}

export function drawTitle(ctx, view, t) {
  backdrop(ctx, t);
  // A causeway strip with the four keepers under a raised banner.
  for (let x = 0; x < COLS; x++) drawTile(ctx, x % 3 === 0 ? '~' : '.', 256 + x * TILE, 470, x, 0);
  const heroes = ['warden', 'longbow', 'tidecaller', 'skirmisher'];
  heroes.forEach((cls, i) => {
    drawUnitFigure(ctx, { id: i + 1, cls, side: 'hero' }, 430 + i * 130, 452, 1.7, t);
  });
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(640, 470); ctx.lineTo(640, 250); ctx.stroke();
  ctx.fillStyle = '#2f7fd0';
  ctx.beginPath(); ctx.moveTo(640, 250); ctx.lineTo(770, 282); ctx.lineTo(640, 318); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 44px Georgia'; ctx.fillText('⚑', 668, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('TIDEBOUND', W / 2, 138);
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('B A N N E R', W / 2, 224);
  ctx.fillStyle = PALETTE.foam; ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Turn-based tactics on a drowning causeway — grid, ranges, turn order, and a standard to raise.', W / 2, 572);
  ctx.fillStyle = PALETTE.paper; ctx.font = '18px Georgia, serif';
  ctx.fillText('3 missions · 4 keepers with abilities · terrain that changes the plan · every shot previewed', W / 2, 606);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('▶  Click or press Enter to march', W / 2, 656);
  ctx.textAlign = 'left';
  view.buttons = [{ id: 'start', x: 0, y: 0, w: W, h: H }];
}

export function drawCampaign(ctx, state, view, t) {
  backdrop(ctx, t);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('⚑ THE CAMPAIGN', 48, 70);
  ctx.fillStyle = PALETTE.foam; ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('Three fights down the sinking road. HP and levels carry; the party mends 45% between missions.', 48, 102);
  // Road with three mission nodes.
  ctx.strokeStyle = 'rgba(217,192,138,0.8)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(150, 300); ctx.quadraticCurveTo(450, 180, 640, 290);
  ctx.quadraticCurveTo(840, 400, 1130, 260); ctx.stroke();
  const nodes = [[150, 300], [640, 290], [1130, 260]];
  MISSIONS.forEach((m, i) => {
    const [x, y] = nodes[i];
    const done = i < state.missionIdx, current = i === state.missionIdx;
    ctx.fillStyle = done ? '#57c96b' : current ? PALETTE.gold : '#33506b';
    ctx.strokeStyle = '#fff'; ctx.lineWidth = current ? 4 : 2;
    ctx.beginPath(); ctx.arc(x, y, current ? 44 : 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10202f'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(i + 1), x, y + 12);
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(m.title.split('· ')[1], x, y + 78);
    ctx.fillStyle = PALETTE.muted; ctx.font = '14.5px Georgia, serif';
    wrap(ctx, m.objective, Math.max(24, Math.min(x - 130, W - 284)), y + 102, 260, 18);
    ctx.textAlign = 'left';
  });
  // Roster cards.
  const roster = ['warden', 'longbow', 'tidecaller', 'skirmisher'];
  roster.forEach((cls, i) => {
    const c = CLASSES[cls];
    const carried = state.campaign.roster?.[i];
    const x = 48 + i * 302, y = 478;
    panel(ctx, x, y, 286, 168);
    drawUnitFigure(ctx, { id: i + 1, cls, side: 'hero' }, x + 46, y + 62, 1.25, t);
    ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(c.hero, x + 88, y + 40);
    ctx.fillStyle = '#7cc4ff'; ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`${c.name} Lv${carried?.level || 1} · R${c.range[0]}–${c.range[1]} · Mv${c.move}`, x + 88, y + 62);
    ctx.fillStyle = PALETTE.muted; ctx.font = '13.5px Georgia, serif';
    wrap(ctx, `${c.blurb} Ability: ${c.ability.name}.`, x + 16, y + 108, 254, 17);
  });
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`▶  Click / Enter — begin ${MISSIONS[state.missionIdx].title}`, W / 2, 690);
  ctx.textAlign = 'left';
  view.buttons = [{ id: 'begin', x: 0, y: 0, w: W, h: H }];
}

export function drawGrade(ctx, state, view, t) {
  backdrop(ctx, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('⚑ THE STANDARD RISES', W / 2, 190);
  ctx.fillStyle = PALETTE.paper; ctx.font = '21px Georgia, serif';
  ctx.fillText('The causeway holds for another tide. The keepers walk home under their banner.', W / 2, 240);
  panel(ctx, 390, 290, 500, 240);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(state.campaign.grade || 'B — Roadkeeper', W / 2, 386);
  ctx.fillStyle = PALETTE.foam; ctx.font = '19px Georgia, serif';
  ctx.fillText(`Total rounds ${state.campaign.totalRounds} · Foes felled ${state.campaign.kills} · Keepers down ${state.campaign.heroesDown}`, W / 2, 446);
  ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('▶  Click / Enter — march again (new seed)', W / 2, 620);
  ctx.textAlign = 'left';
  view.buttons = [{ id: 'again', x: 0, y: 0, w: W, h: H }];
}
