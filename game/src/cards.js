// Card, relic and enemy definitions. All names and flavour are original.
// A card is data plus a small effect description the combat engine reads:
//   dmg / hits / block / draw / energy / heal / gold
//   brine  = damage at the start of the enemy turn, then -1 (poison-like)
//   exposed= takes 50% more attack damage (vulnerable-like)
//   dimmed = deals 25% less attack damage (weak-like)
//   bright = +damage on every attack card (strength-like)
//   all    = hits every enemy;  exhaust = leaves the fight after use

export const CARDS = {
  jab:      { name: 'Spark Jab',    cost: 1, kind: 'attack', icon: '✦', hue: 24,  text: 'Deal 6 damage.', dmg: 6 },
  guard:    { name: 'Tide Guard',   cost: 1, kind: 'skill',  icon: '≈', hue: 199, text: 'Gain 5 Block.', block: 5 },
  dart:     { name: 'Salt Dart',    cost: 1, kind: 'attack', icon: '➶', hue: 96,  text: 'Deal 3 damage. Apply 3 Brine.', dmg: 3, brine: 3 },
  kindle:   { name: 'Kindle',       cost: 0, kind: 'skill',  icon: '♨', hue: 38,  text: 'Gain 1 Energy. Draw 1 card. Exhaust.', energy: 1, draw: 1, exhaust: true },
  cleave:   { name: 'Harbor Sweep', cost: 1, kind: 'attack', icon: '⌒', hue: 14,  text: 'Deal 5 damage to ALL enemies.', dmg: 5, all: true },
  flurry:   { name: 'Gull Flurry',  cost: 1, kind: 'attack', icon: '≋', hue: 48,  text: 'Deal 3 damage twice.', dmg: 3, hits: 2 },
  lantern:  { name: 'Brighten',     cost: 1, kind: 'power',  icon: '☀', hue: 45,  text: 'Gain 2 Bright. (Bright adds damage to every attack.)', bright: 2 },
  flare:    { name: 'Signal Flare', cost: 1, kind: 'skill',  icon: '✺', hue: 340, text: 'Apply 2 Exposed. Draw 1 card.', exposed: 2, draw: 1 },
  douse:    { name: 'Douse',        cost: 1, kind: 'skill',  icon: '☂', hue: 222, text: 'Apply 2 Dimmed. Gain 4 Block.', dimmed: 2, block: 4 },
  bulwark:  { name: 'Reef Bulwark', cost: 2, kind: 'skill',  icon: '⛨', hue: 187, text: 'Gain 13 Block.', block: 13 },
  riptide:  { name: 'Riptide',      cost: 2, kind: 'attack', icon: '↯', hue: 205, text: 'Deal 12 damage. Draw 1 card.', dmg: 12, draw: 1 },
  brinepool:{ name: 'Brine Pool',   cost: 1, kind: 'skill',  icon: '♒', hue: 130, text: 'Apply 5 Brine to ALL enemies. Exhaust.', brine: 5, all: true, exhaust: true },
  echo:     { name: 'Echo Bell',    cost: 1, kind: 'skill',  icon: '♪', hue: 268, text: 'Draw 2 cards. Gain 3 Block.', draw: 2, block: 3 },
  anchor:   { name: 'Drop Anchor',  cost: 2, kind: 'attack', icon: '⚓', hue: 32,  text: 'Deal damage equal to your Block (min 8).', dmgFromBlock: true },
  mend:     { name: 'Mend Sails',   cost: 1, kind: 'skill',  icon: '✚', hue: 150, text: 'Heal 6 HP. Exhaust.', heal: 6, exhaust: true },
  salvage:  { name: 'Salvage',      cost: 0, kind: 'skill',  icon: '◉', hue: 52,  text: 'Gain 14 gold. Draw 1 card. Exhaust.', gold: 14, draw: 1, exhaust: true },
  storm:    { name: 'Storm Lantern',cost: 3, kind: 'attack', icon: 'ϟ', hue: 258, text: 'Deal 9 damage to ALL enemies. Apply 1 Exposed to ALL.', dmg: 9, all: true, exposed: 1 },
  twin:     { name: 'Twin Flames',  cost: 2, kind: 'attack', icon: '♞', hue: 8,   text: 'Deal 7 damage twice.', dmg: 7, hits: 2 },
  undertow: { name: 'Undertow',     cost: 1, kind: 'attack', icon: '↙', hue: 176, text: 'Deal 8 damage. If it kills, gain 1 Energy.', dmg: 8, energyOnKill: 1 },
  glass:    { name: 'Glass Buoy',   cost: 1, kind: 'skill',  icon: '◎', hue: 160, text: 'Gain 7 Block. Next turn, draw 1 extra card.', block: 7, drawNext: 1 },
  oath:     { name: 'Keeper Oath',  cost: 2, kind: 'power',  icon: '♜', hue: 42,  text: 'Gain 1 Bright and 8 Block. Heal 3 HP.', bright: 1, block: 8, heal: 3 },
  net:      { name: 'Fishing Net',  cost: 1, kind: 'skill',  icon: '▦', hue: 110, text: 'Apply 1 Dimmed and 2 Brine to ALL enemies.', dimmed: 1, brine: 2, all: true },
  moonwell: { name: 'Moonwell',     cost: 1, kind: 'skill',  icon: '☽', hue: 230, text: 'Heal 4 HP. Draw 1 card.', heal: 4, draw: 1 },
  broadside:{ name: 'Broadside',    cost: 2, kind: 'attack', icon: '✷', hue: 20,  text: 'Deal 6 damage to ALL enemies. Gain 6 Block.', dmg: 6, all: true, block: 6 },
};

export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'guard', 'dart', 'kindle'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => !['jab', 'guard'].includes(id));

export const RELICS = {
  brassKey:   { name: 'Brass Harbor Key', icon: '⚷', text: 'Start each fight with 6 Block.' },
  oilFlask:   { name: 'Whale-Oil Flask',  icon: '⚗', text: 'Your first attack each fight deals +4 damage.' },
  tideChart:  { name: 'Tide Chart',       icon: '⌖', text: 'Draw 1 extra card on turn 1.' },
  shellPurse: { name: 'Shell Purse',      icon: '◍', text: 'Gain 25% more gold from fights.' },
  stormGlass: { name: 'Storm Glass',      icon: '⧗', text: 'Heal 4 HP after every fight.' },
  emberwick:  { name: 'Ember Wick',       icon: '♨', text: 'Gain 1 extra Energy on turn 1.' },
  coralHeart: { name: 'Coral Heart',      icon: '♥', text: '+10 Max HP. Heal 10 HP now.' },
  gullFeather:{ name: 'Gull Feather',     icon: '≀', text: 'Cards that Exhaust also draw 1 card.' },
};

// Enemy patterns are intent cycles: atk / multi / block / buff / debuff / brine.
export const ENEMIES = {
  crab:    { name: 'Lantern Crab',   hp: 28, hue: 16,  shape: 'crab',   pattern: [['atk', 7], ['block', 6], ['atk', 9]] },
  eel:     { name: 'Glass Eel',      hp: 22, hue: 168, shape: 'eel',    pattern: [['multi', 3, 2], ['debuff', 1], ['atk', 8]] },
  gull:    { name: 'Fog Gull',       hp: 20, hue: 210, shape: 'gull',   pattern: [['atk', 6], ['atk', 6], ['buff', 2]] },
  barnacle:{ name: 'Barnacle Brute', hp: 42, hue: 96,  shape: 'brute',  pattern: [['block', 9], ['atk', 11], ['atk', 8]] },
  wisp:    { name: 'Drowned Wisp',   hp: 24, hue: 262, shape: 'wisp',   pattern: [['brine', 2], ['atk', 7], ['debuff', 1]] },
  squid:   { name: 'Ink Squid',      hp: 34, hue: 288, shape: 'squid',  pattern: [['atk', 8], ['multi', 2, 3], ['block', 7]] },
  keeper:  { name: 'Hollow Keeper',  hp: 58, hue: 42,  shape: 'keeper', elite: true, pattern: [['atk', 12], ['buff', 2], ['multi', 4, 2], ['block', 10]] },
  leviathan:{ name: 'Pale Leviathan',hp: 66, hue: 192, shape: 'leviathan', elite: true, pattern: [['atk', 13], ['brine', 3], ['atk', 10], ['buff', 2]] },
  boss:    { name: 'The Unlit Admiral', hp: 118, hue: 350, shape: 'admiral', boss: true,
             pattern: [['atk', 14], ['multi', 5, 2], ['buff', 2], ['atk', 17], ['block', 14], ['debuff', 2]] },
};

export const FIGHT_TABLES = [
  ['crab'], ['gull', 'gull'], ['eel', 'crab'], ['wisp', 'gull'],
  ['barnacle'], ['squid', 'wisp'], ['eel', 'eel', 'gull'], ['crab', 'squid'],
];
export const ELITE_TABLES = [['keeper'], ['leviathan'], ['keeper', 'wisp']];
