// Battle state: one mission at a time, initiative queue, campaign carry-over.
import { COLS, ROWS } from './config.js';
import { MISSIONS } from './missions.js';
import { makeUnit } from './units.js';
import { makeRng } from './random.js';

export function newCampaign(seed = 1) {
  return {
    seed, missionIdx: 0, roster: null, // roster carries hp/xp/level between missions
    totalRounds: 0, kills: 0, heroesDown: 0, grade: null,
  };
}

export function startMission(campaign, idx = campaign.missionIdx) {
  const m = MISSIONS[idx];
  const rng = makeRng(campaign.seed * 1000 + idx * 77 + 13);
  const heroes = m.heroes.map(([cls, x, y], i) => {
    const carried = campaign.roster?.[i];
    const u = makeUnit(cls, x, y, carried ? { level: carried.level, xp: carried.xp } : {});
    if (carried) {
      u.maxHp += (carried.level - 1) * 4; u.atk += carried.level - 1;
      u.hp = Math.min(u.maxHp, Math.max(8, Math.round(carried.hpFrac * u.maxHp)));
    }
    return u;
  });
  const foes = m.foes.map(([cls, x, y]) => makeUnit(cls, x, y));
  const state = {
    campaign, mission: m, missionIdx: idx, rng,
    grid: m.map.map((row) => [...row]),
    units: [...heroes, ...foes], round: 1, queue: [], activeId: null,
    log: [`${m.title} — ${m.objective}.`], over: null, reinforced: false,
    bossSummoned: false, selectedId: null, mode: 'move', // move|attack|ability|mend
    previewId: null, cursor: { x: heroes[0].x, y: heroes[0].y },
    floats: [], shake: 0, bannerRaised: false,
  };
  buildQueue(state);
  return state;
}

export function buildQueue(state) {
  state.queue = state.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id).map((u) => u.id);
  for (const u of state.units) { u.acted = false; u.moved = false; if (u.cd > 0) u.cd--; }
  state.activeId = state.queue[0] ?? null;
}

export const unitById = (s, id) => s.units.find((u) => u.id === id);
export const activeUnit = (s) => unitById(s, s.activeId);
export const unitAt = (s, x, y) => s.units.find((u) => u.alive && u.x === x && u.y === y);
export const heroesOf = (s) => s.units.filter((u) => u.side === 'hero');
export const foesOf = (s) => s.units.filter((u) => u.side === 'foe');
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const tileAt = (s, x, y) => (inBounds(x, y) ? s.grid[y][x] : '#');

export function advanceQueue(state) {
  state.queue.shift();
  // Drop the dead from the queue; a fresh round rebuilds initiative.
  state.queue = state.queue.filter((id) => unitById(state, id)?.alive);
  if (!state.queue.length) {
    state.round++;
    for (const u of state.units) u.guard = 0;
    maybeReinforce(state);
    buildQueue(state);
    state.log.push(`— Round ${state.round} —`);
  } else {
    state.activeId = state.queue[0];
  }
  const a = activeUnit(state);
  if (a) { state.selectedId = a.side === 'hero' ? a.id : null; state.mode = 'move'; state.cursor = { x: a.x, y: a.y }; }
}

function maybeReinforce(state) {
  const r = state.mission.reinforcements;
  if (r && !state.reinforced && state.round >= r.round) {
    state.reinforced = true;
    for (const [cls, x, y] of r.units) if (!unitAt(state, x, y)) state.units.push(makeUnit(cls, x, y));
    state.log.push('The tide delivers reinforcements from the east!');
  }
}

export function checkEnd(state) {
  if (state.over) return state.over;
  if (!foesOf(state).some((u) => u.alive)) {
    state.over = 'victory';
    if (state.missionIdx === 2) state.bannerRaised = true;
    state.log.push(state.missionIdx === 2
      ? 'Morvane falls. The Standard rises over the causeway once more.'
      : 'The road is clear — for now. The tide is still coming.');
  } else if (!heroesOf(state).some((u) => u.alive)) {
    state.over = 'defeat';
    state.log.push('The banner slips beneath the water.');
  }
  return state.over;
}

export function finishMission(state) {
  const c = state.campaign;
  c.totalRounds += state.round;
  c.roster = heroesOf(state).map((u) => ({
    level: u.level, xp: u.xp, hpFrac: u.alive ? Math.min(1, u.hp / u.maxHp + 0.45) : 0.4,
  }));
  if (state.missionIdx >= MISSIONS.length - 1) {
    const score = c.kills * 10 - c.totalRounds * 2 - c.heroesDown * 15;
    c.grade = score >= 170 ? 'S — Banner Eternal' : score >= 130 ? 'A — Tidebreaker'
      : score >= 90 ? 'B — Roadkeeper' : 'C — Still Standing';
  }
  return c;
}
