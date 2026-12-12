// Ember Atlas — 9 enemy kinds of the living Ashen Archive. Each has a
// telegraphed intent cycle (ATK / BLOCK / +STR / WEAK with the number)
// so every turn is a planning puzzle, never a surprise.
export const ENEMIES = {
  wisp:   { name: "Ash Wisp", hp: 20, hue: "#ff9a4c", shape: "wisp",
            cycle: [{ t: "atk", n: 7 }, { t: "atk", n: 9 }, { t: "block", n: 6 }] },
  rat:    { name: "Cinder Rat", hp: 18, hue: "#c98a5a", shape: "rat",
            cycle: [{ t: "atk", n: 6 }, { t: "atk", n: 6 }, { t: "str", n: 2 }] },
  moth:   { name: "Margin Moth", hp: 24, hue: "#b9a7ff", shape: "moth",
            cycle: [{ t: "weak", n: 1 }, { t: "atk", n: 8 }, { t: "atk", n: 10 }] },
  bat:    { name: "Bookmark Bat", hp: 22, hue: "#6fc3ff", shape: "bat",
            cycle: [{ t: "atk", n: 5 }, { t: "atk", n: 5 }, { t: "block", n: 8 }, { t: "atk", n: 11 }] },
  fiend:  { name: "Footnote Fiend", hp: 30, hue: "#ff5d73", shape: "fiend",
            cycle: [{ t: "atk", n: 10 }, { t: "str", n: 2 }, { t: "atk", n: 12 }] },
  golem:  { name: "Ink Golem", hp: 52, hue: "#8fe388", shape: "golem", elite: true,
            cycle: [{ t: "block", n: 12 }, { t: "atk", n: 13 }, { t: "atk", n: 9 }, { t: "str", n: 3 }] },
  sphinx: { name: "Catalogue Sphinx", hp: 44, hue: "#f2b544", shape: "sphinx",
            cycle: [{ t: "weak", n: 2 }, { t: "atk", n: 13 }, { t: "block", n: 10 }, { t: "atk", n: 9 }] },
  knight: { name: "Rustbound Knight", hp: 58, hue: "#9ab8d8", shape: "knight", elite: true,
            cycle: [{ t: "block", n: 14 }, { t: "atk", n: 15 }, { t: "str", n: 2 }, { t: "atk", n: 11 }] },
  boss:   { name: "The Unbound Index", hp: 106, hue: "#f2b544", shape: "boss", boss: true,
            cycle: [{ t: "atk", n: 12 }, { t: "weak", n: 2 }, { t: "atk", n: 9 }, { t: "block", n: 14 }, { t: "str", n: 2 }, { t: "atk", n: 16 }] },
};
export const INTENT_LABEL = { atk: "ATK", block: "BLOCK", str: "+STR", weak: "WEAK" };
export const INTENT_COLOR = { atk: "#ff5d73", block: "#6fc3ff", str: "#ffb35c", weak: "#b9a7ff" };
// Encounter tables per floor: pairs early, triples and sphinxes
// later, so the 9-floor climb visibly escalates.
export const ENCOUNTERS = [
  [["wisp", "rat"], ["rat", "rat"], ["wisp", "moth"]],
  [["moth", "bat"], ["wisp", "fiend"], ["bat", "rat"]],
  [["fiend", "moth"], ["bat", "fiend"], ["wisp", "wisp", "rat"]],
  [["fiend", "bat"], ["moth", "fiend"], ["bat", "fiend", "rat"]],
  [["sphinx", "moth"], ["fiend", "bat", "rat"], ["golem", "wisp"]],
  [["sphinx", "bat"], ["fiend", "fiend", "moth"], ["knight", "rat"]],
  [["sphinx", "fiend", "moth"], ["knight", "bat"], ["golem", "fiend"]],
  [["knight", "sphinx"], ["fiend", "sphinx", "bat"], ["golem", "knight"]],
];
export function spawnEnemy(kind, floor, rng) {
  const base = ENEMIES[kind];
  const hp = base.hp + (base.boss ? 0 : floor) + rng.int(0, 3);
  return {
    kind, name: base.name, shape: base.shape, hue: base.hue,
    hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, str: 0,
    cycle: base.cycle, step: rng.int(0, base.cycle.length - 1),
    intent: null, flash: 0, lunge: 0,
  };
}
export function nextIntent(e) {
  const raw = e.cycle[e.step % e.cycle.length];
  e.step += 1;
  e.intent = { t: raw.t, n: raw.t === "atk" ? raw.n + e.str : raw.n };
  return e.intent;
}
