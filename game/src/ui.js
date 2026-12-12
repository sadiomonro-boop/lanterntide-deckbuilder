// DOM rendering for every screen. The engine owns the rules;
// this file only turns run state into readable, clickable HTML.

import { CARDS, RELICS } from './cards.js';
import { ROOM_META, nodeById, reachableNodes } from './state.js';
import { cardDef, canPlay } from './combat.js';
import { drawScene, drawPortrait, drawKeeper } from './art.js';

const $ = (id) => document.getElementById(id);

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

export function cardHtml(instance, opts = {}) {
  const def = cardDef(instance);
  const classes = ['card'];
  if (opts.playable) classes.push('playable');
  if (opts.unplayable) classes.push('unplayable');
  if (opts.selected) classes.push('selected');
  const key = opts.key ? `<span class="card-key">${opts.key}</span>` : '';
  return `<div class="${classes.join(' ')}" data-uid="${instance.uid}" style="--hue:${def.hue}" title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.cost}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art">${def.icon}</div>
    <div class="card-kind">${def.kind}</div>
    <div class="card-text">${esc(def.text)}</div>${key}
  </div>`;
}

export function renderHud(run) {
  $('hud-hp').textContent = `♥ ${Math.max(0, run.hp)}/${run.maxHp}`;
  $('hud-gold').textContent = `◉ ${run.gold}`;
  $('hud-deck').textContent = `Deck ${run.deck.length}`;
  $('hud-seed').textContent = `Seed ${run.seed}`;
  $('hud-relics').innerHTML = run.relics.map((id) => {
    const relic = RELICS[id];
    return `<div class="relic-chip" title="${esc(relic.name)} — ${esc(relic.text)}">${relic.icon}</div>`;
  }).join('');
}

export function renderHandbar(run, selectedUid) {
  const c = run.combat;
  const inCombat = run.screen === 'combat' && c;
  const counts = inCombat
    ? [c.drawPile.length, c.discardPile.length, c.exhaustPile.length]
    : [run.deck.length, 0, 0];
  $('pile-draw').querySelector('.pile-count').textContent = counts[0];
  $('pile-discard').querySelector('.pile-count').textContent = counts[1];
  $('pile-exhaust').querySelector('.pile-count').textContent = counts[2];

  const energy = inCombat ? c.energy : 3;
  const maxEnergy = inCombat ? c.maxEnergy : 3;
  let pips = '';
  for (let i = 0; i < Math.max(maxEnergy, energy); i++) {
    pips += `<div class="energy-pip${i < energy ? '' : ' spent'}"></div>`;
  }
  $('energy').innerHTML = `<div class="energy-lanterns">${pips}</div>
    <div class="energy-text">${energy} / ${maxEnergy}</div>
    <div class="energy-label">ENERGY</div>`;

  if (inCombat) {
    $('hand').innerHTML = c.hand.map((instance, i) => cardHtml(instance, {
      playable: canPlay(run, instance),
      unplayable: !canPlay(run, instance),
      selected: instance.uid === selectedUid,
      key: i + 1,
    })).join('');
    $('turn-label').textContent = `Turn ${c.turn} — your move`;
    $('btn-end').disabled = c.over;
    $('hint').textContent = selectedUid
      ? 'Now click an enemy to strike — or click the card again to put it back.'
      : 'Click a card, then a target. Keys 1–5 select · Space ends turn.';
  } else {
    const counts = new Map();
    for (const entry of run.deck) {
      const label = CARDS[entry.id].name + (entry.upgraded ? '+' : '');
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    const deckChips = [...counts.entries()]
      .map(([label, n]) => `<span class="deck-chip">${esc(label)}${n > 1 ? ` ×${n}` : ''}</span>`).join('');
    const relicChips = run.relics
      .map((id) => `<span class="deck-chip" title="${esc(RELICS[id].text)}">${RELICS[id].icon} ${esc(RELICS[id].name)}</span>`).join('');
    $('hand').innerHTML = `<div class="hand-summary">
      <div class="hand-summary-title">Your deck (${run.deck.length}) · Relics (${run.relics.length})</div>
      ${deckChips}${relicChips}
    </div>`;
    $('btn-end').disabled = true;
    const labels = {
      title: 'A new tide awaits', map: 'Choose your next room',
      reward: 'Choose a reward', rest: 'Rest by the shore',
      shop: 'The night market', event: 'A strange tide…', end: 'The run is over',
    };
    $('turn-label').textContent = labels[run.screen] || '';
    $('hint').textContent = 'Your deck, relics and seed are in the bar above.';
  }
}

function statusChips(fighter, isPlayer) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="status-chip block">⛨ Block ${fighter.block}</span>`);
  if (fighter.bright > 0) chips.push(`<span class="status-chip bright">☀ Bright ${fighter.bright}</span>`);
  if (fighter.brine > 0) chips.push(`<span class="status-chip brine">♒ Brine ${fighter.brine}</span>`);
  if (fighter.exposed > 0) chips.push(`<span class="status-chip exposed">✺ Exposed ${fighter.exposed}</span>`);
  if (fighter.dimmed > 0) chips.push(`<span class="status-chip dimmed">☂ Dimmed ${fighter.dimmed}</span>`);
  if (isPlayer && chips.length === 0) chips.push('<span class="status-chip">No Block — play a Guard!</span>');
  return chips.join('');
}

export function renderCombat(run, selectedUid) {
  const c = run.combat;
  const roomName = c.roomType === 'boss' ? '♛ The Unlit Admiral'
    : c.roomType === 'elite' ? '♜ Elite encounter' : '⚔ Fight on the shore';
  const log = c.log.slice(-3).map(esc).join('<br>');
  const enemies = c.enemies.map((enemy) => {
    const intent = enemy.intent;
    const intentClass = intent.kind === 'block' || intent.kind === 'buff'
      ? (intent.kind === 'buff' ? 'buff' : 'calm') : '';
    const targetable = selectedUid && enemy.alive ? ' targetable' : '';
    return `<div class="enemy-box${enemy.boss ? ' boss' : ''}${enemy.elite ? ' elite' : ''}${enemy.alive ? '' : ' dead'}${targetable}" data-enemy="${enemy.uid}" title="${esc(enemy.name)} — intent: ${esc(intent.text)}">
      <div><span class="intent ${intentClass}">${intent.label}</span></div>
      <canvas width="220" height="220" data-portrait="${enemy.uid}"></canvas>
      <div class="nameplate">${esc(enemy.name)}</div>
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></div>
        <div class="hptext">♥ ${enemy.hp} / ${enemy.maxHp}</div></div>
      <div class="status-row">${statusChips(enemy, false)}</div>
    </div>`;
  }).join('');

  $('screen').innerHTML = `<div class="combat-wrap">
    <div class="combat-top">
      <div class="room-title">${roomName}</div>
      <div class="combat-log">${log}</div>
    </div>
    <div class="arena">
      <div class="keeper-box">
        <canvas id="keeper-canvas" width="220" height="220"></canvas>
        <div class="nameplate">You, the Lantern Keeper</div>
        <div class="hpbar player"><div class="fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div>
          <div class="hptext">♥ ${Math.max(0, run.hp)} / ${run.maxHp}</div></div>
        <div class="status-row">${statusChips(c, true)}</div>
      </div>
      <div class="enemy-row">${enemies}</div>
    </div>
  </div>`;

  drawKeeper($('keeper-canvas'));
  for (const enemy of c.enemies) {
    const canvas = document.querySelector(`canvas[data-portrait="${enemy.uid}"]`);
    if (canvas) drawPortrait(canvas, enemy);
  }
}

export function renderMap(run) {
  const reachable = new Set(reachableNodes(run).map((n) => n.id));
  const all = [...run.map.rows.flat(), run.map.boss];
  const pos = (node) => {
    const rowCount = node.type === 'boss' ? 1 : run.map.rows[node.row].length;
    const x = 7 + (node.row / 8) * 86;
    const y = rowCount === 1 ? 48 : 15 + (node.col / (rowCount - 1)) * 62;
    return { x, y };
  };
  let lines = '';
  for (const node of all) {
    const a = pos(node);
    for (const linkId of node.links) {
      const target = nodeById(run, linkId);
      if (!target) continue;
      const b = pos(target);
      const active = node.id === run.position || (!run.position && node.row === 0);
      lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${active ? '#ffd98a' : 'rgba(190,215,230,0.4)'}" stroke-width="${active ? 3.4 : 2}" stroke-dasharray="7 6"/>`;
    }
  }
  const nodes = all.map((node) => {
    const meta = ROOM_META[node.type];
    const p = pos(node);
    const classes = ['map-node'];
    if (node.type === 'boss') classes.push('boss-node');
    if (reachable.has(node.id)) classes.push('reachable');
    if (node.cleared) classes.push('visited');
    if (node.id === run.position) classes.push('current');
    const you = node.id === run.position ? '<span class="you-label">YOU</span>' : '';
    return `<button class="${classes.join(' ')}" data-node="${node.id}" style="left:${p.x}%;top:${p.y}%;color:${meta.color}" title="${meta.label}">${meta.icon}${you}<span class="node-label">${meta.label}</span></button>`;
  }).join('');
  const legend = ['fight', 'elite', 'rest', 'shop', 'event', 'boss']
    .map((t) => `<span style="color:${ROOM_META[t].color}">${ROOM_META[t].icon}</span> ${ROOM_META[t].label}`).join(' &nbsp;·&nbsp; ');

  $('screen').innerHTML = `<div class="map-wrap">
    <div class="map-head"><h2>⚓ The road to the Unlit Admiral</h2>
      <p>Glowing rooms are reachable. Every road ends at the boss — plan your deck on the way.</p></div>
    <div class="map-board">
      <svg class="map-svg" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </div>`;
}

export function renderTitle(run) {
  $('screen').innerHTML = `<div class="title-wrap"><div class="panel title-panel">
    <h1>🏮 Lanterntide</h1>
    <p class="tagline">The tide took every light in the harbor. Carry yours back, one card at a time.</p>
    <p>Climb a branching map of fights, elites, rests and markets. Read enemy intents,
    spend your lantern energy wisely, and build a deck that can face the Unlit Admiral.</p>
    <div class="title-rules">
      <span>⚔ intent icons show the next enemy move</span>
      <span>🏮 3 energy per turn</span>
      <span>🃏 pick 1 of 3 cards after fights</span>
      <span>♛ one boss ends the run</span>
    </div>
    <button class="big-btn" id="btn-start">Begin the climb</button>
    <div class="seed-row">
      <label for="seed-input">Run seed</label>
      <input id="seed-input" value="${esc(run.seed)}" maxlength="32">
      <button class="ghost-btn" id="btn-seed">Use this seed</button>
    </div>
  </div></div>`;
}

export function renderReward(run) {
  const reward = run.reward;
  const cards = reward.choices.map((instance) => cardHtml(instance, { playable: true })).join('');
  const relicLine = reward.relic
    ? `<p style="margin-top:6px">Relic found: <b style="color:#ffd98a">${RELICS[reward.relic].icon} ${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}</p>`
    : '';
  $('screen').innerHTML = `<div class="center-wrap"><div class="panel" style="text-align:center;max-width:860px">
    <h2>✦ Victory — spoils of the tide</h2>
    <p>You earned <b style="color:#ffd98a">◉ ${reward.gold} gold</b>. Add one card to your deck, or skip to keep it lean.</p>
    ${relicLine}
    <div class="choice-row">${cards}</div>
    <button class="ghost-btn" id="btn-skip">Skip — take no card</button>
  </div></div>`;
}

export function renderRest(run) {
  const upgradable = run.deck.filter((entry) => !entry.upgraded);
  $('screen').innerHTML = `<div class="center-wrap"><div class="panel" style="max-width:680px;width:100%">
    <h2>☾ Rest by the shore</h2>
    <p>The lantern steadies. Choose one: mend your wounds, or hone a card by firelight.</p>
    <div class="option-list">
      <button class="option-btn" id="rest-heal"><b>Sleep</b> — heal 30% of max HP (${Math.floor(run.maxHp * 0.3)} HP). You are at ${run.hp}/${run.maxHp}.</button>
      <button class="option-btn" id="rest-upgrade" ${upgradable.length ? '' : 'disabled'}><b>Hone a card</b> — upgrade a random card in your deck (+3 to its main number, forever).</button>
    </div>
  </div></div>`;
}

export function renderShop(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => `<div>
      ${item.sold ? '<div class="card unplayable" style="--hue:220"><div class="card-name">Sold</div><div class="card-art">✓</div><div class="card-text">Gone with the tide.</div></div>'
        : cardHtml(item.instance, { playable: run.gold >= item.price, unplayable: run.gold < item.price })}
      <div class="price-tag">◉ ${item.price}</div>
    </div>`).join('');
  $('screen').innerHTML = `<div class="center-wrap"><div class="panel" style="text-align:center;max-width:900px">
    <h2>◉ The night market</h2>
    <p>“Shells for sparks, keeper.” You hold <b style="color:#ffd98a">◉ ${run.gold} gold</b>. Click a card to buy it.</p>
    <div class="choice-row">${cards}</div>
    <div style="display:flex;gap:12px;justify-content:center">
      <button class="ghost-btn" id="shop-heal" ${run.gold >= 45 ? '' : 'disabled'}>Buy a hot meal — heal 18 HP (◉ 45)</button>
      <button class="ghost-btn" id="shop-remove" ${run.gold >= 60 && run.deck.length > 5 ? '' : 'disabled'}>Burn a card from your deck (◉ 60)</button>
      <button class="big-btn" id="shop-leave">Leave</button>
    </div>
  </div></div>`;
}

export function renderEvent(run) {
  const event = run.event;
  const options = event.options.map((opt, i) =>
    `<button class="option-btn" data-event="${i}" ${opt.disabled ? 'disabled' : ''}>${opt.html}</button>`).join('');
  $('screen').innerHTML = `<div class="center-wrap"><div class="panel" style="max-width:680px;width:100%">
    <h2>? ${esc(event.title)}</h2>
    <p>${esc(event.text)}</p>
    <div class="option-list">${options}</div>
  </div></div>`;
}

export function renderEnd(run, won) {
  const s = run.stats;
  const deckChips = run.deck.map((entry) =>
    `<span class="deck-chip">${esc(CARDS[entry.id].name)}${entry.upgraded ? '+' : ''}</span>`).join('');
  $('screen').innerHTML = `<div class="center-wrap"><div class="panel" style="text-align:center;max-width:820px">
    <h1>${won ? '🏮 The harbor lights again' : '🌑 Your lantern goes out'}</h1>
    <p style="margin-top:8px">${won
      ? 'The Unlit Admiral bows to a brighter flame. Every window in the harbor glows by dawn.'
      : 'The tide closes over the path — but every run teaches the keeper something. Shuffle up and climb again.'}</p>
    <div class="stats-grid">
      <div class="stat-cell"><div class="stat-num">${s.rooms}</div><div class="stat-name">Rooms cleared</div></div>
      <div class="stat-cell"><div class="stat-num">${s.turns}</div><div class="stat-name">Turns fought</div></div>
      <div class="stat-cell"><div class="stat-num">${s.cardsPlayed}</div><div class="stat-name">Cards played</div></div>
      <div class="stat-cell"><div class="stat-num">${s.damageDealt}</div><div class="stat-name">Damage dealt</div></div>
      <div class="stat-cell"><div class="stat-num">${s.elites}</div><div class="stat-name">Elites felled</div></div>
      <div class="stat-cell"><div class="stat-num">◉ ${s.goldEarned}</div><div class="stat-name">Gold earned</div></div>
    </div>
    <p>Final deck (${run.deck.length} cards) · Seed <b style="color:#9fd8e0">${esc(run.seed)}</b></p>
    <div class="deck-list">${deckChips}</div>
    <div style="margin-top:18px"><button class="big-btn" id="btn-again">New run — new tide</button></div>
  </div></div>`;
}

export function paintScene(run, tick = 0) {
  const mood = run.screen === 'combat'
    ? (run.combat && run.combat.roomType === 'boss' ? 'boss' : 'combat')
    : run.screen === 'rest' || run.screen === 'event' ? 'calm' : 'harbor';
  drawScene($('scene'), mood, tick);
}

export function showBanner(text, ms = 1100) {
  const banner = $('banner');
  banner.textContent = text;
  banner.hidden = false;
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => { banner.hidden = true; }, ms);
}

export function floater(text, xPct, yPct, cls = '') {
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${xPct}%`;
  el.style.top = `${yPct}%`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
