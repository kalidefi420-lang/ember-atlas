// Ember Atlas — boot, frame loop and test hooks. render_game_to_text
// and advanceTime let a headless driver play the real game and verify
// win/lose paths; hooks never touch the seeded run RNG stream.
import { H, W } from "./config.js";
import { S, newRun } from "./state.js";
import { chooseReward, endTurn, enterNode, playCard, roomChoice, startCombat, usePotion } from "./combat.js";
import { reachableNodes } from "./map.js";
import { consumeEvents, draw, initRender, stepFx } from "./render.js";
import { installInput } from "./input.js";
import { setupShot } from "./shots.js";
import { cardView } from "./cards.js";

const canvas = document.getElementById("game");
canvas.width = W; canvas.height = H;
initRender(canvas);
const params = new URLSearchParams(location.search);
let runCounter = 0;
function startRun(seed) {
  runCounter += 1;
  newRun(seed ?? (Number(params.get("seed")) || 1000 + runCounter * 7919));
}
installInput(canvas, () => startRun());
if (params.get("shot")) setupShot(params.get("shot"), Number(params.get("seed")) || 7);
else if (params.get("seed")) startRun(Number(params.get("seed")));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.time += dt;
  consumeEvents();
  stepFx(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function stateText() {
  const r = S.run, c = S.combat;
  return JSON.stringify({
    screen: S.screen, seed: S.seed, log: S.log, overlay: S.overlay,
    hp: r?.hp, maxHp: r?.maxHp, gold: r?.gold, floor: r ? r.floor + 1 : null,
    deck: r?.deck.length, relics: r?.relics, potions: r?.potions, fightsWon: r?.fightsWon,
    battleLog: S.battleLog,
    reachable: r && S.screen === "map" ? reachableNodes(r).map((n) => n.kind) : undefined,
    reward: S.reward ? S.reward.choices.map((ch) => cardView(ch).name) : undefined,
    room: S.room ? { kind: S.room.kind, title: S.room.title, done: S.room.done } : undefined,
    combat: c && S.screen === "combat" ? {
      turn: c.turn, energy: c.energy, maxEnergy: c.maxEnergy, block: c.block, weak: c.weak,
      chain: c.chain, powers: c.powers, bossPhase: c.bossPhase, exhaust: c.exhaust.length,
      hand: c.hand.map((h) => cardView(h).name), handCosts: c.hand.map((h) => cardView(h).cost),
      draw: c.drawPile.length, discard: c.discard.length, target: c.target,
      enemies: c.enemies.map((e) => ({ name: e.name, hp: e.hp, maxHp: e.maxHp, block: e.block, burn: e.burn, vuln: e.vuln, weak: e.weak, intent: e.intent })),
    } : undefined,
    endReason: S.endReason || undefined,
  });
}
window.render_game_to_text = stateText;
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / 16.7));
  for (let i = 0; i < steps; i++) { S.time += 1 / 60; consumeEvents(); stepFx(1 / 60); }
  draw();
};
window.__game = {
  state: S,
  render_game_to_text: stateText,
  advanceTime: window.advanceTime,
  startRun: (seed) => { startRun(seed); draw(); },
  playCardKey: (i) => { const ok = playCard(i); draw(); return ok; },
  usePotion: (i) => { const ok = usePotion(i); draw(); return ok; },
  endTurn: () => { endTurn(); draw(); },
  chooseNode: (i) => { const nodes = reachableNodes(S.run); if (nodes[i]) enterNode(nodes[i]); draw(); },
  chooseReward: (i) => { chooseReward(i); draw(); },
  roomChoice: (i) => { roomChoice(i); draw(); },
  bossFight: (seed) => { newRun(seed); S.run.floor = 8; S.run.nodeIdx = 0; startCombat("boss"); draw(); },
  setHp: (n) => { S.run.hp = n; draw(); },
  setEnemyHp: (i, n) => { if (S.combat?.enemies[i]) S.combat.enemies[i].hp = n; draw(); },
};
draw();
