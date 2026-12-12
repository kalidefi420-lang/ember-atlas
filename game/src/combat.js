// Ember Atlas — game rules: combat turns, card play, enemy intents,
// rewards and the non-combat rooms. Pure state transitions + events;
// rendering and sound only listen.
import { TUNING } from "./config.js";
import { REWARD_POOL, cardView, makeCard } from "./cards.js";
import { ENCOUNTERS, nextIntent, spawnEnemy } from "./enemies.js";
import { S, emit, grantRelic, hasRelic } from "./state.js";

const alive = () => S.combat.enemies.filter((e) => e.hp > 0);
export function startCombat(kind) {
  const floor = S.run.floor;
  let kinds;
  if (kind === "boss") kinds = ["boss"];
  else if (kind === "elite") kinds = ["golem", S.rng.pick(["wisp", "bat", "moth"])];
  else kinds = S.rng.pick(ENCOUNTERS[Math.min(floor, 3)]);
  S.combat = {
    kind, enemies: kinds.map((k) => spawnEnemy(k, floor, S.rng)),
    drawPile: S.rng.shuffle(S.run.deck.slice()), hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: TUNING.energyPerTurn, block: hasRelic("bookmark") ? 6 : 0,
    turn: 0, weak: 0, powers: [], target: 0, over: false,
  };
  S.combat.enemies.forEach(nextIntent);
  S.screen = "combat";
  beginTurn();
  S.log = kind === "boss" ? "The Unbound Index unfolds itself. End the run — or be ended."
    : `${S.combat.enemies.map((e) => e.name).join(" and ")} block the aisle. Intents are shown above them.`;
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = S.rng.shuffle(c.discard); c.discard = [];
      emit("shuffle");
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function beginTurn() {
  const c = S.combat;
  c.turn += 1;
  c.block = c.turn === 1 ? c.block : 0;
  c.maxEnergy = TUNING.energyPerTurn + (c.turn === 1 && hasRelic("compass") ? 1 : 0);
  c.energy = c.maxEnergy;
  const extra = c.powers.filter((p) => p === "drawTurn").length;
  drawCards(TUNING.handSize + extra);
  const burnPow = c.powers.reduce((s, p) => s + (p === "burnTurn" ? 1 : p === "burnTurn2" ? 2 : 0), 0);
  if (burnPow) for (const e of alive()) applyBurn(e, burnPow);
  emit("turn", { turn: c.turn });
}
function applyBurn(e, n) { e.burn += n + (hasRelic("lens") ? 1 : 0); }
function damageEnemy(e, raw) {
  let dmg = raw;
  if (S.combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp = Math.max(0, e.hp - dmg);
  e.flash = 1;
  if (dmg > 0) S.combat.lastHit = { idx: S.combat.enemies.indexOf(e), dmg };
  emit("hitEnemy", { enemy: e, dmg, blocked });
  if (e.hp === 0) emit("enemyDown", { enemy: e });
  return dmg;
}
export function playCard(handIdx) {
  const c = S.combat;
  if (!c || c.over || S.screen !== "combat") return false;
  const inst = c.hand[handIdx];
  if (!inst) return false;
  const card = cardView(inst);
  if (card.cost > c.energy) { S.log = `Not enough Energy for ${card.name}.`; emit("denied"); return false; }
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  const target = alive().includes(c.enemies[c.target]) ? c.enemies[c.target] : alive()[0];
  if (card.block) { c.block += card.block; emit("block", { n: card.block }); }
  if (card.energy) c.energy += card.energy;
  if (card.heal) { S.run.hp = Math.min(S.run.maxHp, S.run.hp + card.heal); emit("heal", { n: card.heal }); }
  if (card.power) c.powers.push(card.power);
  if (target) {
    if (card.dmg) for (let h = 0; h < (card.hits || 1); h++) if (target.hp > 0) damageEnemy(target, card.dmg);
    if (card.burn && target.hp > 0) applyBurn(target, card.burn);
    if (card.vuln && target.hp > 0) target.vuln += card.vuln;
    if (card.weak && target.hp > 0) target.weak += card.weak;
  }
  if (card.dmgAll) for (const e of alive()) damageEnemy(e, card.dmgAll);
  if (card.burnAll) for (const e of alive()) applyBurn(e, card.burnAll);
  if (card.draw) drawCards(card.draw);
  (card.exhaust ? c.exhaust : c.discard).push(inst);
  emit("playCard", { name: card.name });
  S.log = `Played ${card.name}.`;
  checkCombatEnd();
  return true;
}
export function endTurn() {
  const c = S.combat;
  if (!c || c.over || S.screen !== "combat") return;
  c.discard.push(...c.hand); c.hand = [];
  emit("endTurn");
  for (const e of alive()) {
    if (e.burn > 0) {
      e.hp = Math.max(0, e.hp - e.burn);
      emit("burnTick", { enemy: e, dmg: e.burn });
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp === 0) { emit("enemyDown", { enemy: e }); continue; }
    }
    const it = e.intent;
    e.lunge = 1;
    if (it.t === "atk") {
      let dmg = it.n;
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      const blocked = Math.min(c.block, dmg);
      c.block -= blocked; dmg -= blocked;
      S.run.hp = Math.max(0, S.run.hp - dmg);
      emit("hitPlayer", { dmg, blocked, from: e.name });
      S.log = `${e.name} hits for ${dmg}${blocked ? ` (${blocked} blocked)` : ""}.`;
    } else if (it.t === "block") { e.block += it.n; emit("enemyBlock", { enemy: e, n: it.n }); }
    else if (it.t === "str") { e.str += it.n; emit("enemyStr", { enemy: e, n: it.n }); }
    else if (it.t === "weak") { c.weak += it.n; emit("playerWeak", { n: it.n }); S.log = `${e.name} dims your lantern: Weak ${it.n}.`; }
    if (e.vuln > 0) e.vuln -= 1;
    if (e.weak > 0) e.weak -= 1;
    if (S.run.hp <= 0) return loseRun(e.name);
  }
  if (c.weak > 0) c.weak -= 1;
  if (checkCombatEnd()) return;
  alive().forEach(nextIntent);
  beginTurn();
}
function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.over || alive().length) return false;
  c.over = true;
  S.run.fightsWon += 1;
  if (hasRelic("waxseal")) S.run.hp = Math.min(S.run.maxHp, S.run.hp + 3);
  if (c.kind === "boss") {
    S.run.gold += TUNING.bossGold;
    S.screen = "win";
    S.endReason = `The Unbound Index is bound at last. Wren closes the Ashen Archive with ${S.run.hp} HP and ${S.run.gold} gold.`;
    emit("win");
    return true;
  }
  const [lo, hi] = c.kind === "elite" ? TUNING.eliteGold : TUNING.fightGold;
  const gold = S.rng.int(lo, hi);
  S.run.gold += gold;
  const relic = c.kind === "elite" ? grantRelic() : null;
  S.reward = { gold, relic, choices: S.rng.sample(REWARD_POOL, 3).map(makeCard) };
  S.screen = "reward";
  emit("reward", { gold });
  return true;
}
function loseRun(killer) {
  S.screen = "lose";
  S.endReason = `The ink closes over Wren on floor ${S.run.floor + 1}, felled by ${killer}. The atlas keeps its secrets.`;
  emit("lose");
}
export function chooseReward(idx) {
  if (S.screen !== "reward") return;
  if (idx >= 0 && S.reward.choices[idx]) {
    S.run.deck.push(S.reward.choices[idx]);
    S.log = `Added ${cardView(S.reward.choices[idx]).name} to the deck (${S.run.deck.length} cards).`;
    emit("addCard");
  } else S.log = "Skipped the card. The deck stays lean.";
  S.reward = null;
  S.screen = "map";
}
export function enterNode(node) {
  S.run.floor = node.floor;
  S.run.nodeIdx = node.idx;
  node.visited = true;
  emit("enterRoom", { kind: node.kind });
  if (node.kind === "fight" || node.kind === "elite" || node.kind === "boss") return startCombat(node.kind);
  if (node.kind === "rest") {
    S.room = { kind: "rest", heal: Math.floor(S.run.maxHp * TUNING.restHealPct), done: false };
    S.screen = "rest"; S.log = "A reading nook. Rest, or sharpen a card?";
  } else if (node.kind === "treasure") {
    const gold = S.rng.int(...TUNING.treasureGold);
    S.run.gold += gold;
    S.room = { kind: "treasure", gold, relic: grantRelic(), done: false };
    S.screen = "treasure"; S.log = "A brass-bound cache glints between the shelves.";
    emit("treasure", { gold });
  } else {
    const roll = S.rng.next();
    S.room = roll < 0.45
      ? { kind: "event", title: "A Margin Full of Coins", text: "Someone annotated this page with gold leaf. Take it?", choices: [{ label: "Take 20 gold", fx: () => { S.run.gold += 20; } }, { label: "Leave it", fx: () => {} }], done: false }
      : roll < 0.8
      ? { kind: "event", title: "The Warm Hearth Page", text: "This page radiates gentle heat. Rest your eyes a moment.", choices: [{ label: "Heal 10 HP", fx: () => { S.run.hp = Math.min(S.run.maxHp, S.run.hp + 10); } }, { label: "Press on", fx: () => {} }], done: false }
      : { kind: "event", title: "A Page That Bites", text: "Trade a little blood for a sharper deck?", choices: [{ label: "Lose 6 HP, gain a random card", fx: () => { S.run.hp = Math.max(1, S.run.hp - 6); S.run.deck.push(makeCard(S.rng.pick(REWARD_POOL))); } }, { label: "Refuse", fx: () => {} }], done: false };
    S.screen = "event"; S.log = S.room.title;
  }
}
export function roomChoice(idx) {
  const r = S.room;
  if (!r || r.done) return;
  if (r.kind === "rest") {
    if (idx === 0) { S.run.hp = Math.min(S.run.maxHp, S.run.hp + r.heal); S.log = `Rested. Healed ${r.heal} HP.`; emit("heal", { n: r.heal }); }
    else {
      const upgradable = S.run.deck.filter((c) => !c.up);
      if (upgradable.length) { const c = S.rng.pick(upgradable); c.up = true; S.log = `Upgraded ${cardView(c).name}+.`; }
      else S.log = "Every card is already upgraded.";
      emit("upgrade");
    }
  } else if (r.kind === "event") {
    r.choices[idx]?.fx();
    S.log = `Chose: ${r.choices[idx]?.label}.`;
    emit("eventChoice");
  }
  r.done = true;
  S.screen = "map";
}
export function leaveRoom() { S.room = null; S.screen = "map"; }
