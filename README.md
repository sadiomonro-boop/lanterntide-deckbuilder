# lanterntide-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/sadiomonro-boop/lanterntide-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/sadiomonro-boop/lanterntide-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Lanterntide** — an original tide-and-lantern roguelike deckbuilder. The tide took every light in the harbor; carry yours back, one card at a time. Climb a branching map of fights, elites, rests, markets and strange tides, read enemy intents before they hit, spend 3 lantern energy per turn, pick 1 of 3 cards after every fight, collect relics, and face the Unlit Admiral at the end of the road.

- **Complete run:** 8 rows of branching rooms (fight / elite / rest / market / event) ending in a boss, with win and lose screens and full run statistics.
- **Readable combat:** enemy intent icons with numbers, a hand of 5 legible cards with cost pips and keyword text, energy counter, draw/discard/exhaust counts, Block plus original status effects (Brine, Exposed, Dimmed, Bright).
- **Deckbuilding depth:** 24 original cards that combine into plans (Brine + Exposed, Block into Drop Anchor, Bright into multi-hits), card upgrades, relics, a shop, and seeded runs that differ every time.
- **Controls:** mouse (click a card, then a target) and keyboard (1–5 select a card, Space/E ends the turn, Esc deselects).
- **All in code:** canvas-painted harbor scene and creature portraits, procedural WebAudio sounds, no network requests, no build step — everything lives under `game/`.

## Run it

```sh
python3 -m http.server 8000
# then open http://localhost:8000/game/ in desktop Chrome
```

Or grade it the way the bounty does (Node 22, nothing to install):

```sh
node main.ts /output
```

Screenshots in `screenshots/` are real Chromium renders of the game: mid-combat cover, the branching map, a card reward choice, and the boss fight. Add `?seed=your-seed` to the URL to replay an exact run.

Source layout — one clear job per file: `game/src/cards.js` (card/relic/enemy data), `game/src/state.js` (run + branching map), `game/src/combat.js` (turn engine), `game/src/ui.js` (screens), `game/src/art.js` (canvas art), `game/src/audio.js` (procedural sound), `game/src/rng.js` (seeded randomness), `game/src/main.js` (flow + input).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
