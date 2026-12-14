// Tidebound Banner — tuning, palette and board geometry in one place.
export const COLS = 12;
export const ROWS = 8;
export const TILE = 64;
export const BOARD_X = 36;
export const BOARD_Y = 118;
export const W = 1280;
export const H = 720;

export const PALETTE = {
  ink: '#0d1622', deep: '#12263a', sea: '#1b4a63', foam: '#cfe8dd',
  sand: '#d9c08a', sandDark: '#b99c62', grass: '#7fae6d', grassDark: '#5d8a52',
  forest: '#2e6b4f', hill: '#a98a5b', shallow: '#3f8ea6', rock: '#5b6672',
  hero: '#2f7fd0', heroDark: '#1c4f86', foe: '#c84b3c', foeDark: '#7e2a20',
  gold: '#f2c14e', move: 'rgba(80,170,255,0.42)', range: 'rgba(255,90,70,0.40)',
  heal: 'rgba(90,220,150,0.42)', paper: '#f4ead2', muted: '#9db4c4',
  panel: 'rgba(13,26,40,0.92)', line: 'rgba(207,232,221,0.25)',
};

export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1, evade: 0, def: 0, note: 'Open stone road' },
  ',': { name: 'Grass', cost: 1, evade: 5, def: 0, note: '+5 evade' },
  F: { name: 'Kelpwood', cost: 2, evade: 20, def: 1, note: '+20 evade, +1 def, cost 2' },
  H: { name: 'High Reef', cost: 2, evade: 10, def: 1, high: true, note: 'High ground: +10 hit, +1 range, cost 2' },
  '~': { name: 'Shallows', cost: 2, evade: -10, def: 0, note: 'Exposed: -10 evade, cost 2' },
  '#': { name: 'Reef Rock', cost: 99, evade: 0, def: 0, blocks: true, note: 'Impassable, blocks sight' },
  B: { name: 'Banner Stone', cost: 1, evade: 10, def: 1, note: 'The Sunken Standard stands here' },
};

export const TUNING = {
  baseHit: 85, critChance: 10, critMult: 1.6, counterMult: 0.7,
  backstabBonus: 5, flankHit: 10, levelHeal: 0.45, xpPerKill: 34, xpPerHit: 9,
};
