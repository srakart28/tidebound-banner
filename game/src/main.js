// Boot and turn flow: title → campaign map → battles → grade. Input lives here,
// rules live in combat/ai/pathing, drawing lives in render/hud/art.
import { W, H } from './config.js';
import { newCampaign, startMission, activeUnit, advanceQueue, checkEnd, finishMission, unitAt } from './state.js';
import { moveRange, pathTo, canHit } from './pathing.js';
import { resolveAttack, useAbility, mendAlly } from './combat.js';
import { runEnemyTurn } from './ai.js';
import { classOf } from './units.js';
import { drawBattle, drawTitle, drawCampaign, drawGrade, tileCenter } from './render.js';
import { tileFromEvent, buttonAt, KEY_ACTIONS } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { shotScene } from './shots.js';
import { manhattan } from './random.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);

let campaign = newCampaign(seed);
let state = startMission(campaign, 0);
let screen = 'title';
let preMove = null;
const view = { buttons: [], animating: false, animPos: new Map(), aoeTile: null };

if (params.get('shot')) {
  const scene = shotScene(params.get('shot'), seed);
  state = scene.state; campaign = state.campaign; screen = scene.screen;
  if (params.get('shot') === 'battle') view.aoeTile = null;
}

function announce(text) { if (status) status.textContent = text; }

async function animateMove(unit, path) {
  if (!path.length) return;
  view.animating = true;
  let from = tileCenter(unit.x, unit.y);
  for (const step of path) {
    const to = tileCenter(step.x, step.y);
    for (let i = 1; i <= 6; i++) {
      view.animPos.set(unit.id, {
        cx: from.cx + (to.cx - from.cx) * (i / 6),
        cy: from.cy + (to.cy - from.cy) * (i / 6),
      });
      await new Promise((r) => setTimeout(r, 26));
    }
    from = to;
  }
  view.animPos.delete(unit.id);
  view.animating = false;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endActivation() {
  const unit = activeUnit(state);
  if (unit) { unit.acted = true; unit.dashBudget = 0; }
  preMove = null; state.previewId = null; view.aoeTile = null;
  if (checkEnd(state)) { finishIfWon(); return; }
  advanceQueue(state);
  await runFoeActivations();
}

function finishIfWon() {
  if (state.over === 'victory') { sfx.victory(); finishMission(state); }
  if (state.over === 'defeat') sfx.defeat();
  announce(state.log[state.log.length - 1]);
}

async function runFoeActivations() {
  let guard = 0;
  while (!state.over && activeUnit(state)?.side === 'foe' && guard++ < 30) {
    view.animating = true;
    await sleep(620);
    const foe = activeUnit(state);
    const before = { x: foe.x, y: foe.y };
    runEnemyTurn(state, foe);
    if (foe.x !== before.x || foe.y !== before.y) sfx.move();
    if (state.log[state.log.length - 1]?.includes('MISS')) sfx.miss(); else sfx.hit();
    announce(state.log[state.log.length - 1]);
    await sleep(520);
    view.animating = false;
    if (checkEnd(state)) { finishIfWon(); return; }
    advanceQueue(state);
  }
  const a = activeUnit(state);
  if (a?.side === 'hero') { sfx.turn(); announce(`${a.name} to act. ${state.mission.objective}.`); }
}

async function heroMove(unit, tile) {
  const range = moveRange(state, unit, unit.dashBudget || unit.move);
  const path = pathTo(range, unit, tile.x, tile.y);
  if (!range.dist.has(`${tile.x},${tile.y}`)) return false;
  if (!preMove) preMove = { x: unit.x, y: unit.y };
  await animateMove(unit, path);
  unit.x = tile.x; unit.y = tile.y; unit.moved = true; unit.dashBudget = 0;
  state.cursor = { ...tile };
  sfx.move();
  state.mode = 'attack';
  announce(`${unit.name} moved. Choose a red foe to attack, an ability, or Wait.`);
  return true;
}

async function heroAttack(unit, target) {
  const events = resolveAttack(state, unit, target);
  if (events.some((e) => e.type === 'crit')) sfx.crit();
  else if (events.some((e) => e.type === 'miss')) sfx.miss();
  else sfx.hit();
  if (!target.alive) sfx.death();
  announce(state.log[state.log.length - 1]);
  await sleep(480);
  await endActivation();
}

async function handleTile(tile) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'hero' || state.over || view.animating) return;
  const clicked = unitAt(state, tile.x, tile.y);
  state.cursor = { ...tile };
  if (state.mode === 'mend') {
    if (clicked && mendAlly(state, unit, clicked)) { sfx.heal(); await sleep(420); await endActivation(); }
    return;
  }
  if (state.mode === 'ability') {
    const ability = classOf(unit).ability;
    if (ability.id === 'volley') {
      if (manhattan(unit, tile) >= 2 && manhattan(unit, tile) <= 4 && useAbility(state, unit, tile)) {
        sfx.hit(); await sleep(480); await endActivation();
      }
      return;
    }
    if (ability.id === 'wave' && clicked && clicked.side === 'foe'
      && manhattan(unit, clicked) <= 3 && useAbility(state, unit, tile)) {
      sfx.wave(); await sleep(480); await endActivation();
    }
    return;
  }
  if (clicked && clicked.side === 'foe') {
    state.previewId = clicked.id;
    if (canHit(state, unit, clicked)) { await heroAttack(unit, clicked); return; }
    state.mode = unit.moved ? 'attack' : 'move';
    announce(`${clicked.name} is out of range. Blue tiles are moves; red tiles are attack range.`);
    return;
  }
  if (clicked && clicked.id === unit.id) {
    state.mode = state.mode === 'attack' ? 'move' : 'attack';
    sfx.select(); return;
  }
  if (!unit.moved || unit.dashBudget) await heroMove(unit, tile);
}

async function handleButton(id) {
  const unit = activeUnit(state);
  if (id === 'start') { screen = 'campaign'; sfx.select(); return; }
  if (id === 'begin') { screen = 'battle'; sfx.turn(); announce(state.mission.intro); return; }
  if (id === 'continue') {
    if (state.over === 'victory' && state.missionIdx >= 2) { screen = 'grade'; return; }
    if (state.over === 'victory') {
      campaign.missionIdx = state.missionIdx + 1;
      state = startMission(campaign, campaign.missionIdx);
      screen = 'campaign';
    } else {
      state = startMission(campaign, state.missionIdx);
      screen = 'battle';
    }
    return;
  }
  if (id === 'again') {
    campaign = newCampaign(seed + Math.floor(Math.random() * 9999) + 2);
    state = startMission(campaign, 0); screen = 'campaign'; return;
  }
  if (!unit || unit.side !== 'hero' || view.animating) return;
  if (id === 'attack') { state.mode = 'attack'; sfx.select(); }
  if (id === 'mend') { state.mode = 'mend'; sfx.select(); }
  if (id === 'undo' && preMove && unit.moved) {
    unit.x = preMove.x; unit.y = preMove.y; unit.moved = false; preMove = null;
    state.mode = 'move'; sfx.select();
  }
  if (id === 'wait') { state.log.push(`${unit.name} waits, watching the tide.`); await endActivation(); }
  if (id === 'ability') {
    const ability = classOf(unit).ability;
    if (unit.cd > 0) { announce(`${ability.name} is ready in ${unit.cd} round(s).`); return; }
    if (ability.id === 'shieldwall' || ability.id === 'dash') {
      if (useAbility(state, unit, unit)) {
        sfx.heal();
        if (ability.id === 'dash') { state.mode = 'move'; announce('Dash: move again, then attack.'); }
        else { await sleep(420); await endActivation(); }
      }
    } else {
      state.mode = 'ability'; sfx.select();
      announce(ability.id === 'volley' ? 'Volley: click a tile — arrows fall on its 3×3 patch.'
        : 'Wave: click a foe within 3 tiles to damage and push it.');
    }
  }
}

canvas.addEventListener('pointermove', (ev) => {
  const { tile } = tileFromEvent(canvas, ev);
  if (!tile || screen !== 'battle') return;
  state.cursor = tile;
  const u = unitAt(state, tile.x, tile.y);
  const active = activeUnit(state);
  state.previewId = u && active && u.side !== active.side ? u.id : state.previewId;
  view.aoeTile = state.mode === 'ability' && active?.cls === 'longbow' ? tile : null;
});
canvas.addEventListener('click', async (ev) => {
  const { px, py, tile } = tileFromEvent(canvas, ev);
  const btn = buttonAt(view.buttons, px, py);
  if (btn && (screen !== 'battle' || state.over || btn.y > 100)) { await handleButton(btn.id); return; }
  if (screen === 'battle' && tile) await handleTile(tile);
});
window.addEventListener('keydown', async (ev) => {
  const action = KEY_ACTIONS[ev.key];
  if (!action) return;
  ev.preventDefault();
  if (action === 'mute') { announce(toggleMute() ? 'Muted.' : 'Sound on.'); return; }
  if (screen !== 'battle') {
    if (action === 'confirm' || action === 'wait') {
      await handleButton(screen === 'title' ? 'start' : screen === 'campaign' ? 'begin' : 'again');
    }
    return;
  }
  if (state.over) { if (action === 'confirm' || action === 'wait') await handleButton('continue'); return; }
  if (action === 'restart') { state = startMission(campaign, state.missionIdx); return; }
  const c = state.cursor;
  if (action === 'up') c.y = Math.max(0, c.y - 1);
  if (action === 'down') c.y = Math.min(7, c.y + 1);
  if (action === 'left') c.x = Math.max(0, c.x - 1);
  if (action === 'right') c.x = Math.min(11, c.x + 1);
  const u = unitAt(state, c.x, c.y);
  const active = activeUnit(state);
  if (u && active && u.side !== active.side) state.previewId = u.id;
  if (action === 'confirm') await handleTile({ ...c });
  if (action === 'cancel') { state.mode = 'move'; state.previewId = null; }
  if (action === 'attack' || action === 'ability' || action === 'mend' || action === 'wait') {
    await handleButton(action);
  }
});

function frame(t) {
  for (const f of state.floats) f.t++;
  state.floats = state.floats.filter((f) => f.t < 95);
  if (screen === 'title') drawTitle(ctx, view, t);
  else if (screen === 'campaign') drawCampaign(ctx, state, view, t);
  else if (screen === 'grade') drawGrade(ctx, state, view, t);
  else drawBattle(ctx, state, view, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Tidebound Banner. Press Enter to march.');
