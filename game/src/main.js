// Game flow and input: title -> map -> rooms -> reward -> boss -> end.
// Mouse: click a card, then click a target. Keyboard: 1-5 select, Space/E ends turn.

import { CARDS, RELICS, REWARD_POOL } from './cards.js';
import { newRun, nodeById, reachableNodes, heal } from './state.js';
import { startCombat, playCard, endTurn, needsTarget, canPlay, makeCardInstance } from './combat.js';
import * as ui from './ui.js';
import { sfx, setSoundEnabled, soundEnabled } from './audio.js';

let run = newRun(new URLSearchParams(location.search).get('seed') || undefined);
let selectedUid = null;
let busy = false;

function render() {
  ui.renderHud(run);
  ui.paintScene(run, performance.now());
  if (run.screen === 'title') ui.renderTitle(run);
  else if (run.screen === 'map') ui.renderMap(run);
  else if (run.screen === 'combat') ui.renderCombat(run, selectedUid);
  else if (run.screen === 'reward') ui.renderReward(run);
  else if (run.screen === 'rest') ui.renderRest(run);
  else if (run.screen === 'shop') ui.renderShop(run);
  else if (run.screen === 'event') ui.renderEvent(run);
  else if (run.screen === 'end') ui.renderEnd(run, run.won);
  ui.renderHandbar(run, selectedUid);
  wireScreen();
}

function goToMap(message) {
  run.screen = 'map';
  run.combat = null;
  selectedUid = null;
  if (message) run.message = message;
  render();
}

function finishRoom() {
  const node = nodeById(run, run.position);
  if (node) node.cleared = true;
  run.stats.rooms += 1;
}

function enterNode(node) {
  run.position = node.id;
  node.visited = true;
  selectedUid = null;
  sfx.click();
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    run.screen = 'combat';
    startCombat(run, node.type, node.row);
    ui.showBanner(node.type === 'boss' ? '♛ THE UNLIT ADMIRAL' : node.type === 'elite' ? '♜ ELITE' : '⚔ FIGHT', 900);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.screen = 'shop';
    const shopRng = run.rng.fork('shop');
    run.shop = {
      cards: shopRng.sample(REWARD_POOL, 3).map((id) => ({
        instance: makeCardInstance({ id }),
        price: 38 + CARDS[id].cost * 22 + run.rng.int(0, 18),
        sold: false,
      })),
    };
  } else if (node.type === 'event') {
    run.screen = 'event';
    run.event = makeEvent();
  }
  render();
}

function makeEvent() {
  const events = [
    {
      title: 'A bottle on the tide',
      text: 'Inside: a map scrawled by a keeper who never came home, and a few shells.',
      options: [
        { html: '<b>Take the shells</b> — gain ◉ 40 gold.', apply: () => { run.gold += 40; run.stats.goldEarned += 40; return '+40 gold'; } },
        { html: '<b>Study the map</b> — upgrade a random card.', apply: () => upgradeRandom() },
      ],
    },
    {
      title: 'The drowned chapel bell',
      text: 'It rings once, though nothing touches it. Your lantern flame leans toward the sound.',
      options: [
        { html: '<b>Ring it back</b> — heal 14 HP, but the echo costs ◉ 20 gold in offerings.', disabled: run.gold < 20,
          apply: () => { run.gold -= 20; return `Healed ${heal(run, 14)} HP`; } },
        { html: '<b>Walk on</b> — gain a random card for your deck.', apply: () => { const id = run.rng.pick(REWARD_POOL); run.deck.push({ id, upgraded: false }); return `Added ${CARDS[id].name}`; } },
      ],
    },
    {
      title: 'A gambler crab',
      text: '“Double or nothing, keeper?” It clicks a claw over a pile of shells.',
      options: [
        { html: '<b>Gamble ◉ 30</b> — 55% chance to win ◉ 75.', disabled: run.gold < 30,
          apply: () => { run.gold -= 30; if (run.rng.chance(0.55)) { run.gold += 75; run.stats.goldEarned += 75; return 'Won 75 gold!'; } return 'The crab keeps your shells.'; } },
        { html: '<b>Decline politely</b> — heal 6 HP in the quiet.', apply: () => `Healed ${heal(run, 6)} HP` },
      ],
    },
  ];
  return run.rng.pick(events);
}

function upgradeRandom() {
  const candidates = run.deck.filter((entry) => !entry.upgraded);
  if (!candidates.length) return 'Every card already shines.';
  const entry = run.rng.pick(candidates);
  entry.upgraded = true;
  return `Upgraded ${CARDS[entry.id].name}+`;
}

function combatWon() {
  const c = run.combat;
  finishRoom();
  run.stats.fights += 1;
  if (c.roomType === 'elite') run.stats.elites += 1;
  if (run.relics.includes('stormGlass')) heal(run, 4);
  if (c.roomType === 'boss') {
    run.won = true;
    run.screen = 'end';
    sfx.victory();
    render();
    return;
  }
  let gold = c.roomType === 'elite' ? run.rng.int(45, 70) : run.rng.int(18, 34);
  if (run.relics.includes('shellPurse')) gold = Math.floor(gold * 1.25);
  run.gold += gold;
  run.stats.goldEarned += gold;
  let relic = null;
  if (c.roomType === 'elite') {
    const owned = new Set(run.relics);
    const available = Object.keys(RELICS).filter((id) => !owned.has(id));
    if (available.length) {
      relic = run.rng.pick(available);
      run.relics.push(relic);
      if (relic === 'coralHeart') { run.maxHp += 10; heal(run, 10); }
    }
  }
  run.reward = {
    gold, relic,
    choices: run.rng.sample(REWARD_POOL, 3).map((id) => makeCardInstance({ id })),
  };
  run.screen = 'reward';
  run.combat = null;
  sfx.reward();
  render();
}

function combatLost() {
  run.won = false;
  run.screen = 'end';
  sfx.defeat();
  render();
}

function afterAction(events) {
  for (const event of events) {
    if (event.type === 'hit') { ui.floater(`-${event.amount}`, 72, 38, event.brine ? 'good' : ''); sfx.hit(); }
    if (event.type === 'playerHit' && event.amount > 0) { ui.floater(`-${event.amount}`, 18, 42, 'hurt'); sfx.hurt(); }
    if (event.type === 'block') { ui.floater(`⛨ +${event.amount}`, 18, 34, 'good small'); sfx.block(); }
    if (event.type === 'heal') { ui.floater(`♥ +${event.amount}`, 18, 30, 'good'); sfx.heal(); }
    if (event.type === 'gold') { ui.floater(`◉ +${event.amount}`, 50, 26, 'small'); sfx.gold(); }
    if (event.type === 'status' && event.label) ui.floater(event.label, event.targetUid ? 72 : 24, 26, 'small');
  }
  render();
  if (run.combat && run.combat.over) {
    busy = true;
    setTimeout(() => {
      busy = false;
      if (run.combat && run.combat.won) combatWon();
      else if (run.combat) combatLost();
    }, 750);
  }
}

function tryPlay(uid, targetUid) {
  if (busy || run.screen !== 'combat') return;
  const instance = run.combat.hand.find((card) => card.uid === uid);
  if (!instance || !canPlay(run, instance)) return;
  if (needsTarget(instance) && !targetUid) {
    selectedUid = selectedUid === uid ? null : uid;
    sfx.select();
    render();
    return;
  }
  selectedUid = null;
  sfx.card();
  afterAction(playCard(run, uid, targetUid));
}

function doEndTurn() {
  if (busy || run.screen !== 'combat' || run.combat.over) return;
  selectedUid = null;
  sfx.turn();
  sfx.shuffle();
  afterAction(endTurn(run));
}

function wireScreen() {
  const on = (selector, handler) => {
    const el = document.querySelector(selector);
    if (el) el.addEventListener('click', handler);
  };
  on('#btn-start', () => { sfx.click(); goToMap(); });
  on('#btn-seed', () => {
    const value = document.getElementById('seed-input').value.trim();
    run = newRun(value || undefined);
    render();
  });
  on('#btn-again', () => { run = newRun(); selectedUid = null; render(); });
  on('#btn-skip', () => { finishReward(null); });
  on('#rest-heal', () => { heal(run, Math.floor(run.maxHp * 0.3)); sfx.heal(); finishRoom(); goToMap(); });
  on('#rest-upgrade', () => { upgradeRandom(); sfx.reward(); finishRoom(); goToMap(); });
  on('#shop-leave', () => { finishRoom(); goToMap(); });
  on('#shop-heal', () => { if (run.gold >= 45) { run.gold -= 45; heal(run, 18); sfx.heal(); render(); } });
  on('#shop-remove', () => {
    if (run.gold >= 60 && run.deck.length > 5) {
      run.gold -= 60;
      const basics = run.deck.map((e, i) => [e, i]).filter(([e]) => e.id === 'jab' || e.id === 'guard');
      const [, index] = basics.length ? run.rng.pick(basics) : [null, run.rng.int(0, run.deck.length - 1)];
      run.deck.splice(index, 1);
      sfx.card();
      render();
    }
  });

  document.querySelectorAll('.map-node.reachable').forEach((el) => {
    el.addEventListener('click', () => {
      const node = nodeById(run, el.dataset.node);
      if (node) enterNode(node);
    });
  });
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => tryPlay(Number(el.dataset.uid), null));
  });
  document.querySelectorAll('.enemy-box.targetable').forEach((el) => {
    el.addEventListener('click', () => { if (selectedUid) tryPlay(selectedUid, Number(el.dataset.enemy)); });
  });
  if (run.screen === 'reward') {
    document.querySelectorAll('.choice-row .card').forEach((el) => {
      el.addEventListener('click', () => finishReward(Number(el.dataset.uid)));
    });
  }
  if (run.screen === 'shop') {
    document.querySelectorAll('.choice-row .card').forEach((el) => {
      el.addEventListener('click', () => {
        const item = run.shop.cards.find((c) => c.instance.uid === Number(el.dataset.uid));
        if (item && !item.sold && run.gold >= item.price) {
          run.gold -= item.price;
          item.sold = true;
          run.deck.push({ id: item.instance.id, upgraded: false });
          sfx.gold();
          render();
        }
      });
    });
  }
  document.querySelectorAll('[data-event]').forEach((el) => {
    el.addEventListener('click', () => {
      const result = run.event.options[Number(el.dataset.event)].apply();
      sfx.reward();
      finishRoom();
      goToMap();
      ui.showBanner(result, 1300);
    });
  });
}

function finishReward(uid) {
  if (uid) {
    const choice = run.reward.choices.find((c) => c.uid === uid);
    if (choice) run.deck.push({ id: choice.id, upgraded: false });
    sfx.card();
  }
  run.reward = null;
  goToMap();
}

document.getElementById('btn-end').addEventListener('click', doEndTurn);
document.getElementById('btn-restart').addEventListener('click', () => {
  run = newRun();
  selectedUid = null;
  busy = false;
  render();
});
document.getElementById('btn-sound').addEventListener('click', (event) => {
  setSoundEnabled(!soundEnabled());
  event.target.textContent = soundEnabled() ? 'Sound on' : 'Sound off';
  if (soundEnabled()) sfx.click();
});

document.addEventListener('keydown', (event) => {
  if (run.screen === 'combat') {
    if (event.key >= '1' && event.key <= '9') {
      const instance = run.combat.hand[Number(event.key) - 1];
      if (instance) tryPlay(instance.uid, null);
    } else if (event.key === ' ' || event.key === 'Enter' || event.key.toLowerCase() === 'e') {
      event.preventDefault();
      doEndTurn();
    } else if (event.key === 'Escape') {
      selectedUid = null;
      render();
    }
  } else if (run.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    goToMap();
  }
});

// Gentle scene animation (lighthouse beam, tide) without repainting the DOM.
setInterval(() => { if (!document.hidden) ui.paintScene(run, performance.now()); }, 120);

// Screenshot staging: ?shot=cover|map|reward|boss puts the real game into
// that exact state so captures show genuine gameplay, not mock-ups.
function stageShot(kind) {
  run = newRun('lantern-harbor-4217');
  if (kind === 'map') {
    run.screen = 'map';
    run.position = run.map.rows[1][0].id;
    run.map.rows[0].forEach((n) => { n.cleared = true; });
    run.map.rows[1][0].cleared = true;
    run.gold = 137;
    run.deck.push({ id: 'cleave', upgraded: false }, { id: 'flare', upgraded: true });
    run.relics.push('tideChart');
  } else if (kind === 'reward') {
    run.position = run.map.rows[2][0].id;
    run.deck.push({ id: 'cleave', upgraded: false });
    run.reward = {
      gold: 27, relic: null,
      choices: ['storm', 'anchor', 'echo'].map((id) => makeCardInstance({ id })),
    };
    run.screen = 'reward';
  } else if (kind === 'boss') {
    run.position = 'boss';
    run.hp = 54; run.gold = 86;
    run.deck.push(
      { id: 'cleave', upgraded: true }, { id: 'lantern', upgraded: false },
      { id: 'bulwark', upgraded: false }, { id: 'twin', upgraded: false },
      { id: 'flare', upgraded: false }, { id: 'echo', upgraded: false },
    );
    run.relics.push('oilFlask', 'stormGlass');
    run.screen = 'combat';
    startCombat(run, 'boss', 8);
    const c = run.combat;
    c.turn = 3;
    c.block = 6;
    c.bright = 2;
    c.enemies[0].hp = 84;
    c.enemies[0].brine = 4;
    c.enemies[0].intent = { kind: 'atk', label: '⚔ 14', amount: 14, text: 'Attacks for 14' };
    c.discardPile = [makeCardInstance({ id: 'jab' }), makeCardInstance({ id: 'guard' })];
    c.hand = ['twin', 'bulwark', 'flare', 'cleave', 'kindle']
      .map((id) => makeCardInstance({ id, upgraded: id === 'cleave' || id === 'flare' }));
    c.energy = 3;
  } else { // cover: mid-combat, two enemies, a hand worth reading
    run.position = run.map.rows[3][0].id;
    run.hp = 63; run.gold = 124;
    run.deck.push(
      { id: 'cleave', upgraded: false }, { id: 'flare', upgraded: true },
      { id: 'flurry', upgraded: false }, { id: 'echo', upgraded: false },
      { id: 'lantern', upgraded: false },
    );
    run.relics.push('tideChart');
    run.screen = 'combat';
    startCombat(run, 'fight', 3);
    // Force the readable tableau: squid + wisp, one already brine-bitten.
    const c = run.combat;
    c.enemies = c.enemies.slice(0, 2);
    while (c.enemies.length < 2) c.enemies.push({ ...c.enemies[0], uid: 9000 + c.enemies.length });
    c.enemies[0].name = 'Ink Squid'; c.enemies[0].shape = 'squid'; c.enemies[0].hue = 288;
    c.enemies[0].hp = 26; c.enemies[0].maxHp = 34; c.enemies[0].brine = 3; c.enemies[0].exposed = 1;
    c.enemies[0].intent = { kind: 'atk', label: '⚔ 8', amount: 8, text: 'Attacks for 8' };
    c.enemies[1].name = 'Drowned Wisp'; c.enemies[1].shape = 'wisp'; c.enemies[1].hue = 262;
    c.enemies[1].hp = 24; c.enemies[1].maxHp = 24; c.enemies[1].block = 0;
    c.enemies[1].intent = { kind: 'brine', label: '♒ 2 Brine', amount: 2, text: 'Applies 2 Brine to you' };
    c.turn = 2;
    c.block = 5;
    c.discardPile = [makeCardInstance({ id: 'jab' }), makeCardInstance({ id: 'guard' }), makeCardInstance({ id: 'dart' })];
    const wanted = ['cleave', 'flare', 'guard', 'flurry', 'kindle'];
    c.hand = wanted.map((id) => makeCardInstance({ id, upgraded: id === 'flare' }));
    c.energy = 3;
  }
  render();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else render();

// Exposed for automated play-testing in a real browser.
window.__lanterntide = { get run() { return run; }, enterNode, tryPlay, doEndTurn, reachableNodes, newRun: (seed) => { run = newRun(seed); render(); return run; } };
