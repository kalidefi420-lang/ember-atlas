// Ember Atlas — tuning constants, palette and relics. One job: numbers
// and colours every other module reads, so balance lives in one place.
export const W = 1280, H = 480;
export const TUNING = {
  playerHp: 74, startGold: 12, energyPerTurn: 3, handSize: 5,
  floors: 9, restHealPct: 0.35, fightGold: [14, 24], eliteGold: [28, 40],
  bossGold: 40, treasureGold: [24, 40],
};
export const PAL = {
  ink: "#171126", deep: "#241737", panel: "#2e1f47", panel2: "#3a2860",
  parchment: "#f3e3bd", parchment2: "#e8cf9a", gold: "#f2b544",
  ember: "#ff7a3c", ember2: "#ffb35c", teal: "#43d8c3", rose: "#ff5d73",
  violet: "#9a7bff", sky: "#6fc3ff", leaf: "#8fe388", text: "#fff6e0",
  dim: "#cdbde8", line: "#57407f",
};
export const TYPE_COLOR = { attack: "#ff7a3c", skill: "#43d8c3", power: "#9a7bff" };
export const RELICS = {
  compass: { name: "Brass Compass", icon: "◎", text: "+1 Energy on turn 1 of each fight." },
  waxseal: { name: "Wax Seal", icon: "✦", text: "Heal 3 HP after each won fight." },
  bookmark: { name: "Iron Bookmark", icon: "▮", text: "Start each fight with 6 Block." },
  lens: { name: "Ember Lens", icon: "◉", text: "Your Burn applies +1 extra stack." },
  quill: { name: "Chain Quill", icon: "✎", text: "Ember Chain bonus is +3 damage instead of +2." },
  satchel: { name: "Potion Satchel", icon: "⚱", text: "Gain a potion after each elite or treasure." },
};
// Potions: one-use bottles in two slots, clicked or Q/W in combat.
export const POTIONS = {
  tonic: { name: "Ember Tonic", icon: "♥", color: "#ff5d73", text: "Heal 14 HP." },
  aegis: { name: "Aegis Draught", icon: "⛨", color: "#6fc3ff", text: "Gain 14 Block." },
  spark: { name: "Spark Flask", icon: "⚡", color: "#f2b544", text: "Gain 2 Energy. Draw 1." },
};
// Card rarity: frame colour + label on every card, elite rewards
// always offer one rare so the draft visibly escalates.
export const RARITY_COLOR = { common: "#b8a888", uncommon: "#43d8c3", rare: "#f2b544" };
export const ROOM_LABEL = {
  fight: "Fight", elite: "Elite", event: "Event", rest: "Rest",
  treasure: "Treasure", boss: "BOSS",
};
export const ROOM_ICON = {
  fight: "⚔", elite: "♞", event: "?", rest: "☾", treasure: "◆", boss: "♛",
};
