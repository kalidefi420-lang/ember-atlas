// Ember Atlas — mouse + keyboard. Clicks resolve through the hit zones
// render.js rebuilds each frame; keys 1-5 play cards / pick rewards,
// E ends the turn, D toggles the deck, M mutes, Esc closes overlays.
import { S } from "./state.js";
import { chooseReward, endTurn, leaveRoom, playCard, roomChoice, enterNode, usePotion } from "./combat.js";
import { toggleMute, wakeAudio } from "./audio.js";

export function dispatch(action, data, startRun) {
  wakeAudio();
  if (action === "start") startRun();
  else if (action === "card") playCard(data);
  else if (action === "endTurn") endTurn();
  else if (action === "target") { if (S.combat) S.combat.target = data; }
  else if (action === "node") enterNode(data);
  else if (action === "reward") chooseReward(data);
  else if (action === "room") roomChoice(data);
  else if (action === "leave") leaveRoom();
  else if (action === "deck") S.overlay = S.overlay === "deck" ? null : "deck";
  else if (action === "potion") usePotion(data);
}
export function installInput(canvas, startRun) {
  const toLocal = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (ev.clientX - rect.left) * (canvas.width / rect.width), y: (ev.clientY - rect.top) * (canvas.height / rect.height) };
  };
  const zoneAt = (x, y) => {
    for (let i = S.hitZones.length - 1; i >= 0; i--) {
      const z = S.hitZones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  };
  canvas.addEventListener("mousemove", (ev) => {
    const p = toLocal(ev);
    S.hover = zoneAt(p.x, p.y);
    canvas.style.cursor = S.hover ? "pointer" : "default";
  });
  canvas.addEventListener("click", (ev) => {
    const p = toLocal(ev);
    const z = zoneAt(p.x, p.y);
    if (z) dispatch(z.action, z.data, startRun);
  });
  window.addEventListener("keydown", (ev) => {
    const key = ev.key.toLowerCase();
    wakeAudio();
    if (key >= "1" && key <= "9") {
      const idx = Number(key) - 1;
      if (S.screen === "combat") playCard(idx);
      else if (S.screen === "reward") chooseReward(idx);
    } else if (key === "e" || key === " ") { if (S.screen === "combat") endTurn(); }
    else if (key === "d") { if (S.run) S.overlay = S.overlay === "deck" ? null : "deck"; }
    else if (key === "m") toggleMute();
    else if (key === "q") usePotion(0);
    else if (key === "w") usePotion(1);
    else if (key === "escape") S.overlay = null;
    else if (key === "enter" && (S.screen === "title" || S.screen === "win" || S.screen === "lose")) startRun();
  });
}
