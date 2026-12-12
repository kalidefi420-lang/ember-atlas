// Ember Atlas — run state. One plain object holds the whole run; logic
// modules mutate it, render.js only reads it. Presentation effects ride
// the event queue and never feed back into gameplay.
import { TUNING } from "./config.js";
import { STARTER_DECK, makeCard } from "./cards.js";
import { generateMap } from "./map.js";
import { makeRng } from "./random.js";

export const S = {
  screen: "title", seed: 1, rng: null, run: null, combat: null,
  reward: null, room: null, overlay: null, log: "", events: [],
  hitZones: [], hover: null, time: 0, endReason: "",
};
export function emit(type, data = {}) { S.events.push({ type, ...data }); }
export function newRun(seed) {
  S.seed = seed;
  S.rng = makeRng(seed);
  S.run = {
    hp: TUNING.playerHp, maxHp: TUNING.playerHp, gold: TUNING.startGold,
    deck: STARTER_DECK.map(makeCard), relics: ["compass"],
    map: generateMap(S.rng), floor: -1, nodeIdx: 0, fightsWon: 0,
  };
  S.combat = null; S.reward = null; S.room = null; S.overlay = null;
  S.endReason = "";
  S.screen = "map";
  S.log = "Wren charts the Ashen Archive. Choose a room on floor 1.";
  return S.run;
}
export function hasRelic(id) { return S.run.relics.includes(id); }
export function grantRelic() {
  const pool = ["waxseal", "bookmark", "lens"].filter((r) => !hasRelic(r));
  if (!pool.length) return null;
  const id = S.rng.pick(pool);
  S.run.relics.push(id);
  return id;
}
