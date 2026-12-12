// Run state and the branching room map. A run is a seeded climb:
// 8 rows of rooms, then the boss. Each node links forward to 1-2 nodes
// in the next row, so the road ahead is always visible and choices matter.

import { Rng, randomSeedText } from './rng.js';
import { STARTER_DECK } from './cards.js';

export const ROWS = 8;
export const ROOM_META = {
  fight: { icon: '⚔', label: 'Fight',   color: '#e0654a' },
  elite: { icon: '♜', label: 'Elite',   color: '#c94f7c' },
  rest:  { icon: '☾', label: 'Rest',    color: '#5fb878' },
  shop:  { icon: '◉', label: 'Market',  color: '#e0b34a' },
  event: { icon: '?', label: 'Strange Tide', color: '#7a9fe0' },
  boss:  { icon: '♛', label: 'The Unlit Admiral', color: '#e04a5a' },
  start: { icon: '⚓', label: 'Harbor',  color: '#9fd8e0' },
};

function roomTypeFor(rng, row) {
  if (row === 0) return 'fight';
  if (row === ROWS - 1) return rng.chance(0.55) ? 'rest' : 'shop';
  const roll = rng.next();
  if (row >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'rest';
  if (roll < 0.44) return 'shop';
  if (roll < 0.58) return 'event';
  return 'fight';
}

export function buildMap(rng) {
  const rows = [];
  for (let row = 0; row < ROWS; row++) {
    const count = row === 0 ? 2 : rng.int(2, 3);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: `r${row}c${col}`, row, col,
        type: roomTypeFor(rng, row),
        links: [], visited: false, cleared: false,
      });
    }
    rows.push(nodes);
  }
  // Guarantee at least one elite and one rest on every map.
  if (!rows.flat().some((n) => n.type === 'elite')) rows[4][0].type = 'elite';
  if (!rows.flat().some((n) => n.type === 'rest')) rows[ROWS - 1][0].type = 'rest';
  if (!rows.flat().some((n) => n.type === 'shop')) rows[5][rows[5].length - 1].type = 'shop';
  if (!rows.flat().some((n) => n.type === 'event')) rows[2][rows[2].length - 1].type = 'event';

  for (let row = 0; row < ROWS - 1; row++) {
    const here = rows[row];
    const next = rows[row + 1];
    for (const node of here) {
      const span = next.length / here.length;
      const nearest = Math.min(next.length - 1, Math.floor((node.col + 0.5) * span));
      node.links.push(next[nearest].id);
      if (rng.chance(0.55)) {
        const alt = nearest + (rng.chance(0.5) ? 1 : -1);
        if (alt >= 0 && alt < next.length && !node.links.includes(next[alt].id)) {
          node.links.push(next[alt].id);
        }
      }
    }
    // No orphan rooms: every next-row node needs at least one way in.
    for (const target of next) {
      if (!here.some((n) => n.links.includes(target.id))) {
        const donor = here[Math.min(here.length - 1, target.col)];
        donor.links.push(target.id);
      }
    }
  }
  const boss = { id: 'boss', row: ROWS, col: 0, type: 'boss', links: [], visited: false, cleared: false };
  for (const node of rows[ROWS - 1]) node.links = ['boss'];
  return { rows, boss };
}

export function newRun(seedText) {
  const seed = seedText || randomSeedText();
  const rng = new Rng(seed);
  const map = buildMap(rng);
  return {
    seed, rng, map,
    screen: 'title',           // title | map | combat | reward | rest | shop | event | end
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: ['brassKey'],
    position: null,            // current node id, null at the harbor
    combat: null, reward: null, shop: null, event: null,
    stats: { rooms: 0, fights: 0, turns: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, elites: 0 },
    message: '',
  };
}

export function nodeById(run, id) {
  if (id === 'boss') return run.map.boss;
  for (const row of run.map.rows) for (const node of row) if (node.id === id) return node;
  return null;
}

export function reachableNodes(run) {
  if (!run.position) return run.map.rows[0];
  const here = nodeById(run, run.position);
  return here ? here.links.map((id) => nodeById(run, id)).filter(Boolean) : [];
}

export function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}
