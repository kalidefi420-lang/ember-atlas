// Ember Atlas — the 22 cards. Each is data: cost, type, rules text and
// effect fields combat.js applies. Synergies: Burn stacks, Vulnerable
// amplifies hits, Weak blunts intents, draw + energy chain turns.
export const CARDS = {
  strike:    { name: "Strike", cost: 1, type: "attack", icon: "⚔", dmg: 6, text: "Deal 6 damage.", up: { dmg: 9, text: "Deal 9 damage." } },
  guard:     { name: "Guard", cost: 1, type: "skill", icon: "⛨", block: 5, text: "Gain 5 Block.", up: { block: 8, text: "Gain 8 Block." } },
  kindling:  { name: "Kindling", cost: 0, type: "skill", icon: "✧", energy: 1, text: "Gain 1 Energy.", up: { energy: 1, draw: 1, text: "Gain 1 Energy. Draw 1." } },
  spark:     { name: "Ember Spark", cost: 1, type: "attack", icon: "✺", dmg: 4, burn: 2, text: "Deal 4. Apply 2 Burn.", up: { dmg: 6, burn: 3, text: "Deal 6. Apply 3 Burn." } },
  stoke:     { name: "Stoke", cost: 1, type: "skill", icon: "♨", burnAll: 2, text: "Apply 2 Burn to ALL enemies.", up: { burnAll: 3, text: "Apply 3 Burn to ALL enemies." } },
  fan:       { name: "Cinder Fan", cost: 1, type: "attack", icon: "≋", dmg: 3, hits: 2, text: "Deal 3 damage twice.", up: { dmg: 4, text: "Deal 4 damage twice." } },
  lantern:   { name: "Lantern Swing", cost: 2, type: "attack", icon: "☀", dmg: 11, vuln: 1, text: "Deal 11. Apply 1 Vulnerable.", up: { dmg: 14, vuln: 2, text: "Deal 14. Apply 2 Vulnerable." } },
  atlas:     { name: "Atlas Page", cost: 1, type: "skill", icon: "▤", draw: 2, text: "Draw 2 cards.", up: { draw: 3, text: "Draw 3 cards." } },
  margin:    { name: "Margin Note", cost: 0, type: "skill", icon: "✎", draw: 1, block: 3, text: "Draw 1. Gain 3 Block.", up: { draw: 1, block: 6, text: "Draw 1. Gain 6 Block." } },
  bind:      { name: "Binding Cord", cost: 1, type: "skill", icon: "∞", weak: 2, block: 4, text: "Apply 2 Weak. Gain 4 Block.", up: { weak: 3, block: 6, text: "Apply 3 Weak. Gain 6 Block." } },
  expose:    { name: "Expose the Spine", cost: 1, type: "skill", icon: "◎", vuln: 2, text: "Apply 2 Vulnerable.", up: { vuln: 3, text: "Apply 3 Vulnerable." } },
  bulwark:   { name: "Shelf Bulwark", cost: 2, type: "skill", icon: "▦", block: 13, text: "Gain 13 Block.", up: { block: 17, text: "Gain 17 Block." } },
  wildfire:  { name: "Wildfire Index", cost: 2, type: "attack", icon: "♜", dmgAll: 7, burnAll: 1, text: "Deal 7 to ALL. Apply 1 Burn to ALL.", up: { dmgAll: 10, text: "Deal 10 to ALL. Apply 1 Burn to ALL." } },
  second:    { name: "Second Reading", cost: 1, type: "power", icon: "↻", power: "drawTurn", text: "Power: draw +1 card each turn.", up: { power: "drawTurn", draw: 1, text: "Power: draw +1 each turn. Draw 1 now." } },
  furnace:   { name: "Furnace Heart", cost: 2, type: "power", icon: "♥", power: "burnTurn", text: "Power: ALL enemies gain 1 Burn each turn.", up: { power: "burnTurn2", text: "Power: ALL enemies gain 2 Burn each turn." } },
  tonic:     { name: "Ink Tonic", cost: 1, type: "skill", icon: "⚱", heal: 6, exhaust: true, text: "Heal 6 HP. Exhaust.", up: { heal: 10, text: "Heal 10 HP. Exhaust." } },
  heavy:     { name: "Folio Slam", cost: 2, type: "attack", icon: "▩", dmg: 16, text: "Deal 16 damage.", up: { dmg: 21, text: "Deal 21 damage." } },
  flurry:    { name: "Paper Flurry", cost: 1, type: "attack", icon: "❋", dmg: 2, hits: 3, text: "Deal 2 damage 3 times.", up: { dmg: 3, text: "Deal 3 damage 3 times." } },
  relay:     { name: "Ember Relay", cost: 0, type: "skill", icon: "➤", draw: 1, exhaust: true, text: "Draw 1. Exhaust. +Chain.", up: { draw: 2, text: "Draw 2. Exhaust. +Chain." } },
  breath:    { name: "Glassblower's Breath", cost: 2, type: "attack", icon: "♜", dmgAll: 4, burnAll: 2, text: "Deal 4 to ALL. 2 Burn to ALL.", up: { dmgAll: 6, burnAll: 3, text: "Deal 6 to ALL. 3 Burn to ALL." } },
  lantern2:  { name: "Second Lantern", cost: 1, type: "power", icon: "☀", power: "blockTurn", text: "Power: gain 4 Block each turn.", up: { power: "blockTurn", block: 4, text: "Power: gain 4 Block each turn. Gain 4 now." } },
  phoenix:   { name: "Phoenix Page", cost: 2, type: "power", icon: "♨", power: "phoenix", text: "Power: heal 3 HP each turn. Burn never fades.", up: { power: "phoenix", heal: 6, text: "Power: heal 3 each turn. Heal 6 now." } },
};
// Rarity by card id: starters common, synergy pieces uncommon,
// finishers and the two big powers rare.
export const RARITY = {
  strike: "common", guard: "common", kindling: "common", spark: "common",
  stoke: "uncommon", fan: "common", lantern: "uncommon", atlas: "uncommon",
  margin: "common", bind: "uncommon", expose: "uncommon", bulwark: "uncommon",
  wildfire: "rare", second: "uncommon", furnace: "rare", tonic: "uncommon",
  heavy: "rare", flurry: "uncommon", relay: "uncommon", breath: "rare",
  lantern2: "uncommon", phoenix: "rare",
};
export const STARTER_DECK = [
  "strike", "strike", "strike", "strike", "strike",
  "guard", "guard", "guard", "guard",
  "kindling", "spark", "lantern",
];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => id !== "strike" && id !== "guard");
// A deck card instance is {id, up}; cardView merges base + upgrade fields.
export function cardView(inst) {
  const base = CARDS[inst.id];
  const rarity = RARITY[inst.id] || "common";
  return inst.up ? { ...base, ...base.up, id: inst.id, up: true, rarity } : { ...base, id: inst.id, up: false, rarity };
}
export const makeCard = (id) => ({ id, up: false });
