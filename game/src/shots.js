// Ember Atlas — deterministic screenshot scenes (?shot=cover&seed=7).
// Each builds a real mid-run state through the same rules code, so
// the entry screenshots are honest renders of the game itself: a
// floor-4 elite fight with the Chain lit, the 9-floor road, elite
// spoils with a rare on offer, and the boss in phase II.
import { S, logBattle, newRun } from "./state.js";
import { startCombat } from "./combat.js";
import { makeCard } from "./cards.js";
import { spawnEnemy } from "./enemies.js";

const up = (id) => ({ id, up: true });

export function setupShot(name, seed) {
  newRun(seed);
  if (name === "cover") {
    // Mid-run elite on floor 4: three foes, Chain ignited, relics
    // and potions on the belt, a rare + power + upgraded hand.
    S.run.floor = 3; S.run.nodeIdx = 1;
    S.run.map[3][1].visited = true;
    S.run.hp = 54; S.run.gold = 132;
    S.run.deck.push(makeCard("stoke"), makeCard("fan"), up("spark"), makeCard("breath"));
    S.run.relics = ["compass", "lens", "quill"];
    S.run.potions = ["aegis", "spark"];
    startCombat("elite");
    const c = S.combat;
    c.enemies = ["golem", "fiend", "moth"].map((k) => spawnEnemy(k, 3, S.rng));
    c.enemies[0].hp -= 14; c.enemies[0].burn = 4; c.enemies[0].block = 6;
    c.enemies[1].hp -= 9; c.enemies[1].burn = 3; c.enemies[1].vuln = 2;
    c.enemies[2].str = 1;
    c.enemies[0].intent = { t: "atk", n: 13 };
    c.enemies[1].intent = { t: "atk", n: 12 };
    c.enemies[2].intent = { t: "weak", n: 1 };
    c.turn = 3; c.chain = 3; c.energy = 2; c.maxEnergy = 4; c.block = 8;
    c.powers = ["lantern2"];
    c.hand = [up("spark"), makeCard("breath"), makeCard("guard"), makeCard("relay"), makeCard("lantern")];
    c.discard = [makeCard("strike"), makeCard("guard"), makeCard("kindling")];
    c.exhaust = [makeCard("tonic")];
    c.lastHit = { idx: 1, dmg: 11 };
    S.battleLog = [];
    logBattle("Turn 2: Stoke — Burn on ALL foes");
    logBattle("Margin Moth weakens Wren");
    logBattle("Turn 3: Ember Spark+ (chain x3)");
    S.log = "Chain lit +3: block 25 incoming, or burn first?";
  } else if (name === "map") {
    // Floor 4 cleared, choosing the road on floor 5 of 9.
    for (let f = 0; f < 4; f++) S.run.map[f][1].visited = true;
    S.run.floor = 3; S.run.nodeIdx = 1;
    S.run.hp = 54; S.run.gold = 132;
    S.run.deck.push(makeCard("stoke"), makeCard("fan"), up("spark"), makeCard("breath"));
    S.run.relics = ["compass", "lens", "quill"];
    S.run.potions = ["aegis", "spark"];
    S.screen = "map";
    S.log = "Elite bound, relic won. Gold paths are open — another Elite, or Rest before the deep floors?";
  } else if (name === "reward") {
    // Elite spoils: relic, potion, and a rare among the choices.
    S.run.floor = 3; S.run.nodeIdx = 1; S.run.map[3][1].visited = true;
    S.run.hp = 54; S.run.gold = 164;
    S.run.deck.push(makeCard("stoke"), makeCard("fan"), up("spark"));
    S.run.relics = ["compass", "lens", "quill"];
    S.run.potions = ["aegis", "spark"];
    S.reward = {
      gold: 34, relic: "quill",
      choices: [makeCard("breath"), up("fan"), makeCard("phoenix")],
    };
    S.screen = "reward";
  } else if (name === "boss") {
    // Floor 9: The Unbound Index in phase II, Chain lit, belt full.
    S.run.floor = 8; S.run.nodeIdx = 0; S.run.map[8][0].visited = true;
    S.run.deck.push(makeCard("wildfire"), makeCard("furnace"), makeCard("bulwark"),
      up("spark"), makeCard("breath"), makeCard("phoenix"));
    S.run.relics = ["compass", "lens", "quill", "waxseal"];
    S.run.potions = ["tonic", "aegis"];
    S.run.hp = 41; S.run.gold = 187;
    startCombat("boss");
    const c = S.combat;
    c.enemies[0].hp = 52;
    c.enemies[0].burn = 5; c.enemies[0].vuln = 2; c.enemies[0].str = 3;
    c.enemies[0].intent = { t: "atk", n: 19 };
    c.bossPhase = 2;
    c.turn = 6; c.chain = 4; c.energy = 3; c.maxEnergy = 4; c.block = 11;
    c.powers = ["phoenix", "lantern2"];
    c.hand = [makeCard("kindling"), up("lantern"), makeCard("guard"), up("spark"), makeCard("heavy")];
    c.discard = [makeCard("strike"), makeCard("stoke"), makeCard("fan"), makeCard("atlas")];
    c.exhaust = [makeCard("relay")];
    c.lastHit = { idx: 0, dmg: 17 };
    S.battleLog = [];
    logBattle("Boss phase II: +3 STR");
    logBattle("Index burns for 5");
    logBattle("Turn 6: Lantern Swing+ (chain x4)");
    S.log = "Phase II: Chain +3 — finish the Index now.";
  }
  S.events = [];
}
