// Unit classes and abilities as data: four banner-keepers, five tide-born foes.
export const CLASSES = {
  warden: {
    name: 'Warden', hero: 'Mara Vane', side: 'hero', hp: 38, atk: 10, def: 4, move: 4,
    range: [1, 2], speed: 6, weapon: 'Tide Spear', color: '#2f7fd0', glyph: 'spear',
    blurb: 'Holds the road. Spear reaches 2 tiles; Shieldwall guards allies beside her.',
    ability: { id: 'shieldwall', name: 'Shieldwall', cd: 3, desc: 'Self + adjacent allies: +4 DEF until next round.' },
  },
  longbow: {
    name: 'Longbow', hero: 'Ivo Fen', side: 'hero', hp: 27, atk: 11, def: 1, move: 4,
    range: [2, 4], speed: 8, weapon: 'Gullwing Bow', color: '#3fae6a', glyph: 'bow',
    blurb: 'Range 2–4, deadlier from high reef. Volley rains on a 3×3 patch.',
    ability: { id: 'volley', name: 'Volley', cd: 3, range: [2, 4], desc: 'Arrows fall on a 3×3 area: 7 dmg to every foe there.' },
  },
  tidecaller: {
    name: 'Tidecaller', hero: 'Sef Anari', side: 'hero', hp: 28, atk: 8, def: 2, move: 4,
    range: [1, 3], speed: 7, weapon: 'Conch Staff', color: '#38b6c9', glyph: 'staff',
    blurb: 'Mends wounds and shoves the tide itself. Wave pushes foes off good ground.',
    ability: { id: 'wave', name: 'Wave', cd: 2, range: [1, 3], desc: '5 dmg and push the target 2 tiles away. Or Mend an ally for 12.' },
  },
  skirmisher: {
    name: 'Skirmisher', hero: 'Pell Quist', side: 'hero', hp: 30, atk: 10, def: 2, move: 6,
    range: [1, 1], speed: 11, weapon: 'Twin Hooks', color: '#e0a83c', glyph: 'hooks',
    blurb: 'Fastest on the road. +5 dmg when striking a foe an ally also threatens.',
    ability: { id: 'dash', name: 'Dash', cd: 2, desc: 'Move again up to 4 tiles, then still attack.' },
  },
  husk: {
    name: 'Drowned Husk', side: 'foe', hp: 22, atk: 7, def: 1, move: 4,
    range: [1, 1], speed: 5, weapon: 'Rusted Cutlass', color: '#7d8a94', glyph: 'husk',
    blurb: 'What the tide gives back.',
  },
  spitter: {
    name: 'Brine Spitter', side: 'foe', hp: 18, atk: 8, def: 0, move: 4,
    range: [2, 3], speed: 7, weapon: 'Brine Spit', color: '#8a6fc9', glyph: 'spitter',
    blurb: 'Keeps its distance and spits burning brine.',
  },
  brute: {
    name: 'Reef Brute', side: 'foe', hp: 36, atk: 12, def: 3, move: 3,
    range: [1, 1], speed: 4, weapon: 'Anchor Chain', color: '#c84b3c', glyph: 'brute',
    blurb: 'Slow, armoured, and very hard to move.',
  },
  acolyte: {
    name: 'Tide Acolyte', side: 'foe', hp: 20, atk: 7, def: 1, move: 4,
    range: [1, 3], speed: 8, weapon: 'Drowned Bell', color: '#4f9d8f', glyph: 'acolyte',
    blurb: 'Mends the drowned and curses the living.',
  },
  morvane: {
    name: 'Captain Morvane', side: 'foe', hp: 44, atk: 13, def: 4, move: 4,
    range: [1, 2], speed: 9, weapon: 'Standard Pike', color: '#8e2f4f', glyph: 'captain', boss: true,
    blurb: 'He planted the Standard in the reef and drowned holding it.',
  },
};

let nextId = 1;
export function makeUnit(cls, x, y, opts = {}) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, name: opts.name || c.hero || c.name, side: c.side, x, y,
    hp: opts.hp ?? c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    range: [...c.range], speed: c.speed, level: opts.level || 1, xp: opts.xp || 0,
    cd: 0, guard: 0, acted: false, moved: false, alive: true, boss: !!c.boss,
    summoned: !!opts.summoned,
  };
}
export const classOf = (u) => CLASSES[u.cls];
