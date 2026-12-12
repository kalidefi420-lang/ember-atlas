// Ember Atlas — deterministic screenshot scenes (?shot=cover&seed=7).
// Each builds a real mid-run state through the same rules code, so the
// entry screenshots are honest renders of the game itself.
import { S, newRun } from "./state.js";
import { enterNode, startCombat } from "./combat.js";
import { makeCard } from "./cards.js";

export function setupShot(name, seed) {
  newRun(seed);
  if (name === "cover") {
    enterNode(S.run.map[0][1]); // floor-1 fight, two enemies
    const c = S.combat;
    c.enemies[0].burn = 2;
    c.enemies[0].hp = Math.max(8, c.enemies[0].hp - 4);
    c.block = 5; c.energy = 2; // mid-turn: Guard played, planning the rest
    c.enemies[0].intent = { t: "atk", n: 9 };
    if (c.enemies[1]) c.enemies[1].intent = { t: "atk", n: 7 };
    S.log = "Ash Wisp burns. Block 5 up — spend the last 2 Energy, then END TURN (E).";
  } else if (name === "map") {
    // Mid-run: floor 1 cleared, choosing the road on floor 2.
    const first = S.run.map[0][1];
    S.run.floor = 0; S.run.nodeIdx = 1; first.visited = true;
    S.run.deck.push(makeCard("stoke"));
    S.run.gold = 36;
    S.screen = "map";
    S.log = "Floor 1 cleared. Gold paths are open — Elite for a relic, or the Event?";
  } else if (name === "reward") {
    S.run.floor = 0; S.run.nodeIdx = 1; S.run.map[0][1].visited = true;
    S.run.gold = 31;
    S.reward = { gold: 19, relic: null, choices: [makeCard("stoke"), makeCard("fan"), makeCard("spark")] };
    S.screen = "reward";
  } else if (name === "boss") {
    S.run.floor = 4; S.run.nodeIdx = 0; S.run.map[4][0].visited = true;
    S.run.deck.push(makeCard("wildfire"), makeCard("furnace"), makeCard("bulwark"));
    S.run.relics.push("lens");
    S.run.hp = 47; S.run.gold = 88;
    startCombat("boss");
    const c = S.combat;
    c.enemies[0].hp = 41;
    c.enemies[0].burn = 3;
    c.enemies[0].intent = { t: "weak", n: 2 };
    c.hand = ["kindling", "strike", "guard", "spark", "lantern"].map(makeCard);
    c.energy = 3; c.block = 0;
    S.log = "The Unbound Index will WEAKEN you next. Burn ticks for 3 — finish it first.";
  }
  S.events = [];
}
