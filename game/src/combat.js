// Combat maths with an honest preview: every modifier is named before you commit.
import { TERRAIN, TUNING } from './config.js';
import { tileAt, unitAt } from './state.js';
import { canHit } from './pathing.js';
import { clamp, manhattan } from './random.js';
import { classOf, makeUnit } from './units.js';

export function flanked(state, attacker, target) {
  // Another ally of the attacker also threatens the target.
  return state.units.some((u) => u.alive && u.id !== attacker.id
    && u.side === attacker.side && canHit(state, u, target));
}

export function previewAttack(state, attacker, target) {
  const aTile = TERRAIN[tileAt(state, attacker.x, attacker.y)];
  const tTile = TERRAIN[tileAt(state, target.x, target.y)];
  const notes = [];
  let hit = TUNING.baseHit - tTile.evade;
  if (tTile.evade) notes.push(`${tTile.name} ${tTile.evade > 0 ? '+' : ''}${tTile.evade} evade`);
  if (aTile.high && attacker.range[1] > 1) { hit += 10; notes.push('High ground +10 hit'); }
  const isFlank = flanked(state, attacker, target);
  if (isFlank) { hit += TUNING.flankHit; notes.push(`Flanked +${TUNING.flankHit} hit`); }
  hit = clamp(hit, 35, 98);
  let dmg = Math.max(1, attacker.atk - target.def - tTile.def - (target.guard || 0));
  if (attacker.cls === 'skirmisher' && isFlank) { dmg += TUNING.backstabBonus; notes.push(`Backstab +${TUNING.backstabBonus} dmg`); }
  if (tTile.def) notes.push(`${tTile.name} +${tTile.def} def`);
  if (target.guard) notes.push(`Shieldwall +${target.guard} def`);
  const crit = TUNING.critChance + (isFlank ? 10 : 0);
  let counter = null;
  if (canHit(state, target, attacker)) {
    const cDmg = Math.max(1, Math.round((target.atk - attacker.def - aTile.def) * TUNING.counterMult));
    counter = { dmg: cDmg, hit: clamp(TUNING.baseHit - aTile.evade, 35, 98) };
  }
  return { hit, dmg, crit, critDmg: Math.round(dmg * TUNING.critMult), notes, counter, kills: dmg >= target.hp };
}

function gainXp(state, unit, amount) {
  if (unit.side !== 'hero') return;
  unit.xp += amount;
  while (unit.xp >= 100) {
    unit.xp -= 100; unit.level++; unit.maxHp += 4; unit.atk += 1;
    unit.hp = Math.min(unit.maxHp, unit.hp + 8);
    state.log.push(`${unit.name} reaches level ${unit.level}! (+4 HP, +1 ATK)`);
    state.floats.push({ x: unit.x, y: unit.y, text: 'LEVEL UP', color: '#f2c14e', t: 0 });
  }
}

export function applyDamage(state, source, target, amount, label) {
  target.hp -= amount;
  state.floats.push({ x: target.x, y: target.y, text: `-${amount}`, color: target.side === 'hero' ? '#ff9a8a' : '#ffe08a', t: 0 });
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    state.log.push(`${target.name} is taken by the tide.`);
    if (target.side === 'foe') { state.campaign.kills++; if (source) gainXp(state, source, TUNING.xpPerKill); }
    if (target.side === 'hero') state.campaign.heroesDown++;
    if (target.boss) state.log.push('Captain Morvane lets go of the Standard at last.');
  } else if (label) {
    state.log.push(label);
  }
  maybeBossSummon(state);
}

function maybeBossSummon(state) {
  const boss = state.units.find((u) => u.boss && u.alive);
  if (!boss || state.bossSummoned || boss.hp > boss.maxHp / 2) return;
  state.bossSummoned = true;
  let spawned = 0;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]]) {
    if (spawned >= 2) break;
    const x = boss.x + dx, y = boss.y + dy;
    if (x < 0 || y < 0 || x > 11 || y > 7 || unitAt(state, x, y)) continue;
    if (TERRAIN[tileAt(state, x, y)].blocks) continue;
    const u = makeUnit('husk', x, y, { summoned: true });
    state.units.push(u); state.queue.push(u.id); spawned++;
  }
  if (spawned) state.log.push('Morvane rings the drowned bell — husks rise beside him!');
}

export function resolveAttack(state, attacker, target) {
  const p = previewAttack(state, attacker, target);
  const events = [];
  if (!state.rng.chance(p.hit)) {
    const why = p.notes.length ? ` (${p.notes.join('; ')})` : '';
    state.log.push(`${attacker.name} attacks ${target.name} — MISS at ${p.hit}%${why}.`);
    state.floats.push({ x: target.x, y: target.y, text: 'MISS', color: '#cfe8dd', t: 0 });
    events.push({ type: 'miss', unit: target });
  } else {
    const crit = state.rng.chance(p.crit);
    const dmg = crit ? p.critDmg : p.dmg;
    state.log.push(`${attacker.name} hits ${target.name} for ${dmg}${crit ? ' — CRITICAL!' : ''} (${p.hit}% to hit).`);
    applyDamage(state, attacker, target, dmg);
    gainXp(state, attacker, TUNING.xpPerHit);
    events.push({ type: crit ? 'crit' : 'hit', unit: target, dmg });
  }
  if (target.alive && p.counter) {
    if (state.rng.chance(p.counter.hit)) {
      state.log.push(`${target.name} counters for ${p.counter.dmg}.`);
      applyDamage(state, target, attacker, p.counter.dmg);
      events.push({ type: 'counter', unit: attacker, dmg: p.counter.dmg });
    } else {
      state.log.push(`${target.name} counters — and misses (${p.counter.hit}%).`);
      state.floats.push({ x: attacker.x, y: attacker.y, text: 'MISS', color: '#cfe8dd', t: 0 });
    }
  }
  return events;
}

export function useAbility(state, unit, targetTile) {
  const ability = classOf(unit).ability;
  if (!ability || unit.cd > 0) return false;
  if (ability.id === 'shieldwall') {
    unit.guard = 4;
    for (const u of state.units) {
      if (u.alive && u.side === 'hero' && manhattan(u, unit) <= 1) u.guard = 4;
    }
    state.log.push(`${unit.name} raises Shieldwall: +4 DEF for her and adjacent allies.`);
  } else if (ability.id === 'volley') {
    const hit = state.units.filter((u) => u.alive && u.side === 'foe'
      && Math.abs(u.x - targetTile.x) <= 1 && Math.abs(u.y - targetTile.y) <= 1);
    state.log.push(`${unit.name} calls a Volley over the reef — ${hit.length} foe(s) caught.`);
    for (const u of hit) applyDamage(state, unit, u, 7);
    gainXp(state, unit, TUNING.xpPerHit);
  } else if (ability.id === 'wave') {
    const target = unitAt(state, targetTile.x, targetTile.y);
    if (!target || target.side !== 'foe') return false;
    state.log.push(`${unit.name} hurls a Wave at ${target.name}.`);
    applyDamage(state, unit, target, 5);
    if (target.alive) {
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      for (let step = 0; step < 2; step++) {
        const nx = target.x + dx, ny = target.y + dy;
        if (nx < 0 || ny < 0 || nx > 11 || ny > 7) break;
        if (TERRAIN[tileAt(state, nx, ny)].blocks || unitAt(state, nx, ny)) {
          applyDamage(state, unit, target, 3, `${target.name} slams into the reef (+3).`);
          break;
        }
        target.x = nx; target.y = ny;
      }
    }
    gainXp(state, unit, TUNING.xpPerHit);
  } else if (ability.id === 'dash') {
    state.log.push(`${unit.name} dashes across the wet stone.`);
    unit.moved = false; unit.dashBudget = 4;
  } else {
    return false;
  }
  unit.cd = ability.cd + 1; // ticked down at each new round
  return true;
}

export function mendAlly(state, unit, target) {
  if (unit.cls !== 'tidecaller' || target.side !== 'hero' || !target.alive) return false;
  if (manhattan(unit, target) > 3) return false;
  const healed = Math.min(12, target.maxHp - target.hp);
  target.hp += healed;
  state.log.push(`${unit.name} mends ${target.name} for ${healed} HP.`);
  state.floats.push({ x: target.x, y: target.y, text: `+${healed}`, color: '#8affb0', t: 0 });
  gainXp(state, unit, TUNING.xpPerHit);
  return true;
}
