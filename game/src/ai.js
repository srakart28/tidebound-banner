// Enemy AI: score every reachable tile + target, take the best plan, explain it in the log.
import { moveRange, targetsFrom, canHit } from './pathing.js';
import { previewAttack, resolveAttack, mendAlly, useAbility } from './combat.js';
import { heroesOf, foesOf, tileAt } from './state.js';
import { TERRAIN } from './config.js';
import { manhattan } from './random.js';

export function planEnemyTurn(state, unit) {
  // Acolytes mend first when a wounded ally is near.
  if (unit.cls === 'acolyte') {
    const wounded = foesOf(state).filter((u) => u.alive && u.hp < u.maxHp - 6)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded && manhattan(unit, wounded) <= 3) return { type: 'mend', target: wounded };
  }
  const { dist } = moveRange(state, unit);
  let best = null;
  for (const k of dist.keys()) {
    const [x, y] = k.split(',').map(Number);
    const from = { x, y };
    const tile = TERRAIN[tileAt(state, x, y)];
    const shelter = tile.evade / 10 + tile.def * 2;
    for (const target of targetsFrom(state, unit, from)) {
      const probe = { ...unit, x, y };
      const p = previewAttack(state, probe, target);
      let score = (p.dmg * p.hit) / 10 + shelter;
      if (p.kills) score += 60;
      if (target.hp <= 12) score += 18;
      if (target.cls === 'tidecaller' || target.cls === 'longbow') score += 8;
      if (p.counter) score -= p.counter.dmg * 1.2;
      if (!best || score > best.score) best = { type: 'attack', to: from, target, score };
    }
    // No shot from here: value closing distance toward the nearest hero.
    const nearest = Math.min(...heroesOf(state).filter((u) => u.alive)
      .map((u) => manhattan(from, u)), 99);
    const score = -nearest * 3 + shelter - (unit.range[1] > 1 && nearest < 2 ? 12 : 0);
    if (!best || score > best.score) best = { type: 'move', to: from, score };
  }
  return best || { type: 'wait' };
}

export function runEnemyTurn(state, unit) {
  const plan = planEnemyTurn(state, unit);
  if (plan.type === 'mend') {
    // Acolyte mend reuses the same numbers, mirrored.
    const healed = Math.min(10, plan.target.maxHp - plan.target.hp);
    plan.target.hp += healed;
    state.log.push(`${unit.name} tolls the bell: ${plan.target.name} mends ${healed} HP.`);
    state.floats.push({ x: plan.target.x, y: plan.target.y, text: `+${healed}`, color: '#8affb0', t: 0 });
    return plan;
  }
  if (plan.to && (plan.to.x !== unit.x || plan.to.y !== unit.y)) {
    unit.x = plan.to.x; unit.y = plan.to.y; unit.moved = true;
  }
  if (plan.type === 'attack' && plan.target.alive && canHit(state, unit, plan.target)) {
    resolveAttack(state, unit, plan.target);
  } else {
    state.log.push(`${unit.name} advances through the shallows.`);
  }
  return plan;
}

// A greedy hero bot: used by the test suite to play whole campaigns headlessly.
export function planHeroTurn(state, unit) {
  if (unit.cls === 'tidecaller') {
    const wounded = heroesOf(state).filter((u) => u.alive && u.hp < u.maxHp * 0.45)
      .sort((a, b) => a.hp - b.hp)[0];
    if (wounded && manhattan(unit, wounded) <= 3) return { type: 'mend', target: wounded };
  }
  const { dist } = moveRange(state, unit);
  let best = null;
  for (const k of dist.keys()) {
    const [x, y] = k.split(',').map(Number);
    const from = { x, y };
    const tile = TERRAIN[tileAt(state, x, y)];
    const shelter = tile.evade / 10 + tile.def * 2;
    for (const target of targetsFrom(state, unit, from)) {
      const p = previewAttack(state, { ...unit, x, y }, target);
      let score = (p.dmg * p.hit) / 10 + shelter + (p.kills ? 60 : 0) + (target.boss ? 12 : 0);
      if (p.counter) score -= p.counter.dmg;
      if (!best || score > best.score) best = { type: 'attack', to: from, target, score };
    }
    const nearest = Math.min(...foesOf(state).filter((u) => u.alive)
      .map((u) => manhattan(from, u)), 99);
    const score = -nearest * 3 + shelter;
    if (!best || score > best.score) best = { type: 'move', to: from, score };
  }
  return best || { type: 'wait' };
}

export function runHeroBotTurn(state, unit) {
  // Ability use, roughly as a human would: volley clusters, wave brutes, shieldwall in contact.
  if (unit.cd <= 0) {
    if (unit.cls === 'longbow') {
      for (const foe of foesOf(state).filter((u) => u.alive)) {
        const d = manhattan(unit, foe);
        const cluster = foesOf(state).filter((u) => u.alive
          && Math.abs(u.x - foe.x) <= 1 && Math.abs(u.y - foe.y) <= 1).length;
        if (d >= 2 && d <= 4 && cluster >= 2) { useAbility(state, unit, foe); return { type: 'volley' }; }
      }
    }
    if (unit.cls === 'tidecaller') {
      const brute = foesOf(state).find((u) => u.alive && (u.cls === 'brute' || u.boss)
        && manhattan(unit, u) <= 3);
      const wounded = heroesOf(state).some((u) => u.alive && u.hp < u.maxHp * 0.45);
      if (brute && !wounded) { useAbility(state, unit, brute); return { type: 'wave' }; }
    }
    if (unit.cls === 'warden'
      && foesOf(state).some((u) => u.alive && manhattan(unit, u) <= 2)) {
      useAbility(state, unit, unit); return { type: 'shieldwall' };
    }
  }
  const plan = planHeroTurn(state, unit);
  if (plan.type === 'mend') { mendAlly(state, unit, plan.target); return plan; }
  if (plan.to) { unit.x = plan.to.x; unit.y = plan.to.y; unit.moved = true; }
  if (plan.type === 'attack' && plan.target.alive && canHit(state, unit, plan.target)) {
    resolveAttack(state, unit, plan.target);
  }
  return plan;
}
