// Deterministic screenshot scenes (?shot=battle|campaign|wave|boss&seed=1):
// real game states, arranged mid-fight so every required element is visible.
import { newCampaign, startMission } from './state.js';

function forceActive(state, unit, mode, preview) {
  state.activeId = unit.id;
  state.selectedId = unit.id;
  state.mode = mode;
  state.queue = [unit.id, ...state.units.filter((u) => u.alive && u.id !== unit.id)
    .sort((a, b) => b.speed - a.speed).map((u) => u.id)];
  if (preview) { state.previewId = preview.id; state.cursor = { x: preview.x, y: preview.y }; }
  return state;
}
const byCls = (s, cls, n = 0) => s.units.filter((u) => u.cls === cls)[n];
function place(u, x, y, hp) { u.x = x; u.y = y; if (hp) u.hp = hp; return u; }

export function shotScene(name, seed = 1) {
  const campaign = newCampaign(seed);
  if (name === 'campaign') {
    campaign.missionIdx = 1;
    campaign.roster = [
      { level: 2, xp: 40, hpFrac: 0.9 }, { level: 2, xp: 65, hpFrac: 0.8 },
      { level: 1, xp: 80, hpFrac: 1 }, { level: 2, xp: 20, hpFrac: 0.75 },
    ];
    campaign.kills = 5;
    return { screen: 'campaign', state: startMission(campaign, 1) };
  }
  if (name === 'wave') {
    const s = startMission(campaign, 0);
    s.round = 3;
    place(byCls(s, 'warden'), 5, 3, 26);
    place(byCls(s, 'skirmisher'), 6, 5, 19);
    place(byCls(s, 'longbow'), 3, 6, 24);
    const sef = place(byCls(s, 'tidecaller'), 5, 5, 21);
    const husk = place(byCls(s, 'husk', 0), 7, 4, 13);
    place(byCls(s, 'husk', 1), 8, 3, 22);
    place(byCls(s, 'spitter'), 9, 4, 18);
    place(byCls(s, 'acolyte'), 10, 5, 20);
    place(byCls(s, 'husk', 2), 8, 6, 9);
    s.log = [
      'Pell Quist attacks Drowned Husk — MISS at 65% (Kelpwood +20 evade).',
      'Mara Vane hits Drowned Husk for 9 (85% to hit).',
      'Sef Anari readies Wave: 5 dmg and push 2 tiles — into the shallows.',
    ];
    s.floats = [{ x: 7, y: 3, text: 'MISS', color: '#cfe8dd', t: 18 }];
    return { screen: 'battle', state: forceActive(s, sef, 'ability', husk) };
  }
  if (name === 'boss') {
    campaign.roster = [
      { level: 3, xp: 10, hpFrac: 0.6 }, { level: 3, xp: 30, hpFrac: 0.55 },
      { level: 2, xp: 70, hpFrac: 0.7 }, { level: 3, xp: 5, hpFrac: 0.5 },
    ];
    campaign.kills = 14;
    const s = startMission(campaign, 2);
    s.round = 6; s.bossSummoned = true;
    const mara = place(byCls(s, 'warden'), 5, 4, 17);
    place(byCls(s, 'longbow'), 3, 6, 11);
    place(byCls(s, 'tidecaller'), 4, 5, 14);
    place(byCls(s, 'skirmisher'), 6, 5, 12);
    const boss = place(byCls(s, 'morvane'), 7, 4, 16);
    place(byCls(s, 'brute'), 6, 2, 21);
    place(byCls(s, 'husk', 0), 8, 3, 8);
    place(byCls(s, 'spitter'), 10, 4, 18);
    place(byCls(s, 'acolyte'), 9, 5, 7);
    
    s.log = [
      'Morvane rings the drowned bell — husks rise beside him!',
      'Ivo Fen hits Captain Morvane for 8 — CRITICAL! (95% to hit).',
      'The Standard is one good round from rising. Hold the banner stone!',
    ];
    s.floats = [{ x: 7, y: 4, text: '-8', color: '#ffe08a', t: 22 }];
    return { screen: 'battle', state: forceActive(s, mara, 'attack', boss) };
  }
  // Default cover: mission 2 mid-ambush, Longbow lining up a shot.
  campaign.roster = [
    { level: 2, xp: 30, hpFrac: 0.85 }, { level: 2, xp: 55, hpFrac: 0.9 },
    { level: 2, xp: 15, hpFrac: 0.8 }, { level: 1, xp: 90, hpFrac: 0.7 },
  ];
  campaign.kills = 5;
  const s = startMission(campaign, 1);
  s.round = 3; s.reinforced = true;
  place(byCls(s, 'warden'), 5, 4, 24);
  const ivo = place(byCls(s, 'longbow'), 4, 2, 19);
  place(byCls(s, 'tidecaller'), 4, 5, 20);
  place(byCls(s, 'skirmisher'), 6, 5, 15);
  place(byCls(s, 'brute'), 8, 3, 29);
  place(byCls(s, 'husk', 0), 7, 2, 13);
  place(byCls(s, 'husk', 1), 7, 5, 22);
  const spitter = place(byCls(s, 'spitter', 0), 8, 1, 12);
  place(byCls(s, 'spitter', 1), 10, 5, 18);
  place(byCls(s, 'acolyte'), 9, 4, 20);
  s.log = [
    'The tide delivers reinforcements from the east!',
    'Mara Vane raises Shieldwall: +4 DEF for her and adjacent allies.',
    'Ivo Fen takes the high reef: +1 range, +10 hit. The Spitter is exposed.',
  ];
  s.floats = [{ x: 7, y: 2, text: '-9', color: '#ffe08a', t: 20 }];
  return { screen: 'battle', state: forceActive(s, ivo, 'attack', spitter) };
}
