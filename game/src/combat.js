// Turn-based combat engine. Pure logic, no DOM: the UI calls these
// functions and renders the result, which keeps the rules testable.

import { CARDS, ENEMIES, FIGHT_TABLES, ELITE_TABLES } from './cards.js';

let uidCounter = 1;

export function makeCardInstance(deckEntry) {
  return { uid: uidCounter++, id: deckEntry.id, upgraded: !!deckEntry.upgraded };
}

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.upgraded) return base;
  // Upgraded cards grow their main number; the printed text must match
  // the real effect, so the delta follows whichever number comes first.
  const up = { ...base, name: base.name + '+' };
  if (up.dmg) up.dmg += 3;
  if (up.block) up.block += 3;
  if (up.brine) up.brine += 2;
  if (up.heal) up.heal += 3;
  if (up.bright) up.bright += 1;
  if (up.exposed) up.exposed += 1;
  if (up.dimmed) up.dimmed += 1;
  if (up.gold) up.gold += 10;
  if (up.draw) up.draw += 1; // Kindle+ and friends draw one more
  // Rewrite every printed number by the keyword that follows it, so the
  // card text always matches the upgraded effect exactly.
  up.text = base.text
    .replace(/(\d+) damage/g, (m, n) => `${Number(n) + 3} damage`)
    .replace(/(\d+) Block/g, (m, n) => `${Number(n) + 3} Block`)
    .replace(/(\d+) Brine/g, (m, n) => `${Number(n) + 2} Brine`)
    .replace(/(\d+) Exposed/g, (m, n) => `${Number(n) + 1} Exposed`)
    .replace(/(\d+) Dimmed/g, (m, n) => `${Number(n) + 1} Dimmed`)
    .replace(/(\d+) Bright/g, (m, n) => `${Number(n) + 1} Bright`)
    .replace(/Heal (\d+)/g, (m, n) => `Heal ${Number(n) + 3}`)
    .replace(/(\d+) gold/g, (m, n) => `${Number(n) + 10} gold`)
    .replace(/min (\d+)/g, (m, n) => `min ${Number(n) + 3}`)
    .replace(/Draw (\d+)/g, (m, n) => `Draw ${Number(n) + 1}`)
    + ' (Upgraded)';
  return up;
}

function makeEnemy(run, enemyId, depthBonus) {
  const def = ENEMIES[enemyId];
  const hp = def.hp + depthBonus + run.rng.int(0, 6);
  return {
    uid: uidCounter++, id: enemyId, name: def.name, shape: def.shape, hue: def.hue,
    hp, maxHp: hp, block: 0, bright: 0,
    brine: 0, exposed: 0, dimmed: 0,
    pattern: def.pattern, step: run.rng.int(0, def.pattern.length - 1),
    intent: null, alive: true, elite: !!def.elite, boss: !!def.boss,
  };
}

export function intentOf(enemy) {
  const [kind, a, b] = enemy.pattern[enemy.step % enemy.pattern.length];
  if (kind === 'atk') return { kind, label: `⚔ ${a + enemy.bright}`, amount: a + enemy.bright, text: `Attacks for ${a + enemy.bright}` };
  if (kind === 'multi') return { kind, label: `⚔ ${a + enemy.bright}×${b}`, amount: a + enemy.bright, hits: b, text: `Attacks ${b} times for ${a + enemy.bright}` };
  if (kind === 'block') return { kind, label: `⛨ ${a} Block`, amount: a, text: `Gains ${a} Block` };
  if (kind === 'buff') return { kind, label: `☀ +${a} Bright`, amount: a, text: `Gains ${a} Bright (more damage)` };
  if (kind === 'debuff') return { kind, label: `☂ ${a} Dimmed`, amount: a, text: `Dims you for ${a} turn(s)` };
  if (kind === 'brine') return { kind, label: `♒ ${a} Brine`, amount: a, text: `Applies ${a} Brine to you` };
  return { kind, label: '?', amount: 0, text: 'Unknown' };
}

export function startCombat(run, roomType, row) {
  let table;
  if (roomType === 'boss') table = ['boss'];
  else if (roomType === 'elite') table = run.rng.pick(ELITE_TABLES);
  else table = run.rng.pick(FIGHT_TABLES);
  const depthBonus = Math.floor(row * 1.6);
  const enemies = table.map((id) => makeEnemy(run, id, roomType === 'fight' ? depthBonus : 0));
  for (const e of enemies) e.intent = intentOf(e);

  const combat = {
    roomType, row, enemies, turn: 0,
    energy: 0, maxEnergy: 3,
    drawPile: run.rng.shuffle(run.deck.map(makeCardInstance)),
    hand: [], discardPile: [], exhaustPile: [],
    block: run.relics.includes('brassKey') ? 6 : 0,
    bright: 0, brine: 0, dimmed: 0, exposed: 0,
    drawNextBonus: 0, firstAttackUsed: false,
    log: [], over: false, won: false,
  };
  run.combat = combat;
  beginPlayerTurn(run, true);
  return combat;
}

export function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
      c.log.push('Discard shuffled into draw pile.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discardPile.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  run.stats.turns += 1;
  // Brine ticks on you at the start of your turn.
  if (c.brine > 0) {
    damagePlayer(run, c.brine, true);
    c.log.push(`Brine stings you for ${c.brine}.`);
    c.brine -= 1;
  }
  checkCombatEnd(run);
  if (c.over) return;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy + (first && run.relics.includes('emberwick') ? 1 : 0);
  let draw = 5 + c.drawNextBonus;
  c.drawNextBonus = 0;
  if (first && run.relics.includes('tideChart')) draw += 1;
  drawCards(run, draw);
  // Dimmed/Exposed on you tick down at the start of endTurn instead,
  // so a 1-turn debuff covers your whole turn.
}

export function damagePlayer(run, amount, ignoreBlock = false) {
  const c = run.combat;
  let left = amount;
  if (!ignoreBlock && c && c.block > 0) {
    const absorbed = Math.min(c.block, left);
    c.block -= absorbed;
    left -= absorbed;
  }
  run.hp -= left;
  return left;
}

function damageEnemy(run, enemy, raw) {
  const c = run.combat;
  let amount = raw;
  if (enemy.exposed > 0) amount = Math.floor(amount * 1.5);
  let left = amount;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, left);
    enemy.block -= absorbed;
    left -= absorbed;
  }
  enemy.hp -= left;
  run.stats.damageDealt += left;
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    enemy.hp = 0;
    c.log.push(`${enemy.name} is extinguished.`);
  }
  return left;
}

export function needsTarget(instance) {
  const def = cardDef(instance);
  return !def.all && (def.dmg || def.dmgFromBlock || def.brine || def.exposed || def.dimmed);
}

export function canPlay(run, instance) {
  const c = run.combat;
  return c && !c.over && cardDef(instance).cost <= c.energy;
}

// Returns a list of events for the UI: {type:'hit'|'block'|'heal'|..., target, amount}
export function playCard(run, uid, targetUid) {
  const c = run.combat;
  const index = c.hand.findIndex((card) => card.uid === uid);
  if (index < 0 || c.over) return [];
  const instance = c.hand[index];
  const def = cardDef(instance);
  if (def.cost > c.energy) return [];
  const living = c.enemies.filter((e) => e.alive);
  let targets = def.all ? living : living.filter((e) => e.uid === targetUid);
  if (needsTarget(instance) && targets.length === 0) targets = living.slice(0, 1);
  if (needsTarget(instance) && targets.length === 0) return [];

  c.energy -= def.cost;
  c.hand.splice(index, 1);
  run.stats.cardsPlayed += 1;
  const events = [{ type: 'play', card: def.name }];
  const killedBefore = c.enemies.filter((e) => !e.alive).length;

  if (def.dmg || def.dmgFromBlock) {
    const hits = def.hits || 1;
    for (const target of targets) {
      for (let h = 0; h < hits && target.alive; h++) {
        let raw = def.dmgFromBlock
          ? Math.max(instance.upgraded ? 11 : 8, c.block)
          : def.dmg + c.bright;
        if (c.dimmed > 0) raw = Math.floor(raw * 0.75);
        if (!c.firstAttackUsed && run.relics.includes('oilFlask')) raw += 4;
        const dealt = damageEnemy(run, target, raw);
        events.push({ type: 'hit', targetUid: target.uid, amount: dealt });
      }
    }
    c.firstAttackUsed = true;
  }
  for (const target of targets) {
    if (def.brine) { target.brine += def.brine; events.push({ type: 'status', targetUid: target.uid, label: `Brine ${target.brine}` }); }
    if (def.exposed) { target.exposed += def.exposed; events.push({ type: 'status', targetUid: target.uid, label: 'Exposed' }); }
    if (def.dimmed) { target.dimmed += def.dimmed; events.push({ type: 'status', targetUid: target.uid, label: 'Dimmed' }); }
  }
  if (def.block) { c.block += def.block; events.push({ type: 'block', amount: def.block }); }
  if (def.bright) { c.bright += def.bright; events.push({ type: 'status', label: `Bright ${c.bright}` }); }
  if (def.energy) c.energy += def.energy;
  if (def.draw) drawCards(run, def.draw);
  if (def.drawNext) c.drawNextBonus += def.drawNext;
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); events.push({ type: 'heal', amount: def.heal }); }
  if (def.gold) { run.gold += def.gold; run.stats.goldEarned += def.gold; events.push({ type: 'gold', amount: def.gold }); }

  const killedNow = c.enemies.filter((e) => !e.alive).length;
  if (def.energyOnKill && killedNow > killedBefore) c.energy += def.energyOnKill;

  if (def.exhaust) {
    c.exhaustPile.push(instance);
    if (run.relics.includes('gullFeather')) drawCards(run, 1);
  } else if (def.kind !== 'power') {
    c.discardPile.push(instance);
  } else {
    c.exhaustPile.push(instance);
  }
  c.log.push(`Played ${def.name}.`);
  checkCombatEnd(run);
  return events;
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return;
  if (c.enemies.every((e) => !e.alive)) { c.over = true; c.won = true; }
  if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; }
}

// Enemy phase: brine ticks, then each living enemy acts on its intent.
export function endTurn(run) {
  const c = run.combat;
  const events = [];
  if (!c || c.over) return events;
  if (c.dimmed > 0) c.dimmed -= 1;
  if (c.exposed > 0) c.exposed -= 1;
  c.discardPile.push(...c.hand);
  c.hand = [];

  for (const enemy of c.enemies) {
    if (!enemy.alive) continue;
    if (enemy.brine > 0) {
      const dealt = damageEnemy(run, enemy, enemy.brine);
      events.push({ type: 'hit', targetUid: enemy.uid, amount: dealt, brine: true });
      enemy.brine -= 1;
    }
    // Exposed/Dimmed tick after the enemy acts (below), so a 1-turn
    // debuff you applied covers the enemy's whole turn.
  }
  checkCombatEnd(run);
  if (c.over) return events;

  for (const enemy of c.enemies) {
    if (!enemy.alive || run.hp <= 0) continue;
    const intent = enemy.intent;
    enemy.block = 0;
    if (intent.kind === 'atk' || intent.kind === 'multi') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        let raw = intent.amount;
        if (enemy.dimmed > 0) raw = Math.floor(raw * 0.75);
        if (c.exposed > 0) raw = Math.floor(raw * 1.5);
        const dealt = damagePlayer(run, raw);
        events.push({ type: 'playerHit', amount: dealt, from: enemy.name });
      }
    } else if (intent.kind === 'block') {
      enemy.block += intent.amount;
      events.push({ type: 'enemyBlock', targetUid: enemy.uid, amount: intent.amount });
    } else if (intent.kind === 'buff') {
      enemy.bright += intent.amount;
      events.push({ type: 'status', targetUid: enemy.uid, label: `Bright ${enemy.bright}` });
    } else if (intent.kind === 'debuff') {
      c.dimmed += intent.amount;
      events.push({ type: 'status', label: 'You are Dimmed' });
    } else if (intent.kind === 'brine') {
      c.brine += intent.amount;
      events.push({ type: 'status', label: `Brine ${c.brine} on you` });
    }
    enemy.step += 1;
    enemy.intent = intentOf(enemy);
  }
  for (const enemy of c.enemies) {
    if (enemy.exposed > 0) enemy.exposed -= 1;
    if (enemy.dimmed > 0) enemy.dimmed -= 1;
  }
  checkCombatEnd(run);
  if (!c.over) beginPlayerTurn(run);
  return events;
}
