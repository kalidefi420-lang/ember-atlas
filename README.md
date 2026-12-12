# Ember Atlas

![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/kalidefi420-lang/ember-atlas/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/kalidefi420-lang/ember-atlas/reward.svg)

A roguelike deckbuilder for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).

Wren, lantern-keeper and cartographer of the Ashen Archive, climbs a
living library whose ink has come alive. Read every enemy intent
(ATK / BLOCK / +STR / WEAK), spend 3 Energy a turn, draft 1 of 3 cards
after each fight, choose your road on a 5-floor branching map, and bind
The Unbound Index — or the ink takes you.

- 18 cards with Burn / Vulnerable / Weak / draw / energy synergies
- 7 enemy kinds with telegraphed intent cycles, elites and a boss
- Rest, treasure and event rooms; 4 relics; seeded runs replay identically
- Canvas art and WebAudio synth, no assets, no network, no build step

Play: serve `game/` with any static server (`node serve.ts`) and open it
in desktop Chrome. Mouse or keys 1–5 play cards, E ends the turn, click
an enemy to target it, D views the deck, M mutes.

Entry program: `node main.ts` copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (else `/output`) and writes `dossier.json`.

MIT licensed — see LICENSE.
