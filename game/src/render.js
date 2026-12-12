// Ember Atlas — all drawing. Canvas art (archive shelves, Wren, seven
// enemy shapes, cards, map) plus presentation-only juice: particles,
// floating numbers, trauma shake and hit flash, fed by the event queue.
import { H, PAL, POTIONS, RARITY_COLOR, RELICS, ROOM_ICON, ROOM_LABEL, TYPE_COLOR, W } from "./config.js";
import { cardView } from "./cards.js";
import { chainBonus, incomingDamage } from "./combat.js";
import { INTENT_COLOR, INTENT_LABEL } from "./enemies.js";
import { reachableNodes } from "./map.js";
import { S } from "./state.js";
import { blip } from "./audio.js";

let ctx = null;
const particles = [], floaters = [];
let trauma = 0, fxSeed = 987654321;
const enemyPos = new Map();
let handSig = "", handBorn = 0;
const fxRand = () => { fxSeed = (Math.imul(fxSeed, 1103515245) + 12345) >>> 0; return fxSeed / 4294967296; };
export function initRender(canvas) { ctx = canvas.getContext("2d"); }

function burst(x, y, color, n = 14, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = fxRand() * Math.PI * 2, v = speed * (0.3 + fxRand() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.7, t: 0, color, r: 2 + fxRand() * 3 });
  }
}
function floater(x, y, text, color, size = 26) {
  floaters.push({ x: x + (fxRand() - 0.5) * 30, y, text, color, size, t: 0, life: 1.05 });
}
export function consumeEvents() {
  for (const ev of S.events.splice(0)) {
    const p = ev.enemy ? enemyPos.get(ev.enemy) : null;
    if (ev.type === "hitEnemy" && p) { floater(p.x, p.y - 60, ev.dmg ? `-${ev.dmg}` : "BLOCKED", ev.dmg ? "#ffd166" : PAL.sky); burst(p.x, p.y, PAL.ember, 16); trauma = Math.min(1, trauma + 0.35); blip("hit"); }
    else if (ev.type === "burnTick" && p) { floater(p.x, p.y - 60, `Burn -${ev.dmg}`, PAL.ember2, 22); burst(p.x, p.y + 20, PAL.ember, 10, 90); }
    else if (ev.type === "enemyDown" && p) { burst(p.x, p.y, "#ffffff", 30, 220); floater(p.x, p.y - 70, "DOWN!", PAL.gold, 30); trauma = Math.min(1, trauma + 0.5); }
    else if (ev.type === "hitPlayer") { floater(215, 150, ev.dmg ? `-${ev.dmg} HP` : "BLOCKED", ev.dmg ? PAL.rose : PAL.sky); trauma = Math.min(1, trauma + (ev.dmg ? 0.55 : 0.2)); burst(215, 200, PAL.rose, 14); blip("hit"); }
    else if (ev.type === "block") { floater(215, 150, `+${ev.n} Block`, PAL.sky, 22); blip("block"); }
    else if (ev.type === "heal") { floater(215, 150, `+${ev.n} HP`, PAL.leaf, 24); burst(215, 210, PAL.leaf, 16, 90); blip("heal"); }
    else if (ev.type === "playCard") blip("play");
    else if (ev.type === "denied") { trauma = Math.min(1, trauma + 0.15); blip("denied"); }
    else if (ev.type === "reward" || ev.type === "treasure") blip("coin");
    else if (ev.type === "win") { burst(640, 200, PAL.gold, 60, 300); blip("win"); }
    else if (ev.type === "lose") blip("lose");
    else if (ev.type === "endTurn" || ev.type === "turn") blip("turn");
    else if (ev.type === "addCard" || ev.type === "upgrade" || ev.type === "enterRoom") blip("pick");
  }
}
export function stepFx(dt) {
  trauma = Math.max(0, trauma - dt * 1.8);
  for (const p of particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
  for (const f of floaters) { f.t += dt; f.y -= 46 * dt; }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > floaters[i].life) floaters.splice(i, 1);
  if (S.combat) for (const e of S.combat.enemies) { e.flash = Math.max(0, e.flash - dt * 5); e.lunge = Math.max(0, e.lunge - dt * 3); }
}

// ---------- shared drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color = PAL.text, align = "center", weight = 700, font = "Georgia, serif") {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxW, size, color, lh = 17) {
  ctx.font = `600 ${size}px Verdana, sans-serif`;
  const words = str.split(" "); let line = "", yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { text(line.trim(), x, yy, size, color, "center", 600, "Verdana, sans-serif"); line = ""; yy += lh; }
    line += word + " ";
  }
  if (line.trim()) text(line.trim(), x, yy, size, color, "center", 600, "Verdana, sans-serif");
  return yy;
}
function zone(x, y, w, h, action, data) { S.hitZones.push({ x, y, w, h, action, data }); }
function button(x, y, w, h, label, action, data, fill = PAL.ember, size = 19) {
  const hov = S.hover && S.hover.action === action && S.hover.data === data;
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  rr(x, y, w, h, 12); ctx.fillStyle = hov ? PAL.ember2 : fill; ctx.fill(); ctx.restore();
  rr(x, y, w, h, 12); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
  const darkInk = [PAL.ember, PAL.ember2, PAL.teal, PAL.gold].includes(hov ? PAL.ember2 : fill);
  text(label, x + w / 2, y + h / 2 + 1, size, darkInk ? "#2a1608" : PAL.parchment);
  zone(x, y, w, h, action, data);
}
function background() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  // Dawn-archive gradient, brightened by the Dec 13 evolution run
  // (430 variants; cleaned winner genes, fitness 99.34 vs 99.22).
  g.addColorStop(0, "hsl(262,46%,30%)"); g.addColorStop(0.62, "hsl(262,48%,22%)"); g.addColorStop(1, "hsl(262,52%,15%)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Moonlit arched windows behind the shelves (evolved v2 backdrop).
  for (let i = 0; i < 3; i++) {
    const ax = 300 + i * 340;
    ctx.fillStyle = "rgba(242,181,68,.19)";
    ctx.beginPath(); ctx.moveTo(ax - 95, 292); ctx.lineTo(ax - 95, 150);
    ctx.quadraticCurveTo(ax, 40, ax + 95, 150); ctx.lineTo(ax + 95, 292); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(242,181,68,.34)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "rgba(255,246,224,.85)"; ctx.beginPath(); ctx.arc(ax + 34, 128, 17, 0, 7); ctx.fill();
    ctx.fillStyle = "hsl(255,48%,20%)"; ctx.beginPath(); ctx.arc(ax + 44, 122, 15, 0, 7); ctx.fill();
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.fillRect(ax - 70 + (k * 53) % 140, 92 + (k * 37) % 130, 2.4, 2.4);
    }
  }
  // Archive shelves: rows of book spines behind the action.
  const spineCols = ["#5b3a6e", "#7a4a3a", "#3a5a6e", "#6e5a2e", "#4a3a7a", "#7a3a4e", "#2e6e5a"];
  for (let row = 0; row < 3; row++) {
    const y = 58 + row * 74;
    let x = -10, i = row * 37;
    while (x < W + 10) {
      const bw = 16 + ((i * 29) % 18), bh = 52 + ((i * 17) % 16);
      ctx.fillStyle = spineCols[i % spineCols.length];
      ctx.globalAlpha = 0.41;
      ctx.fillRect(x, y + 64 - bh, bw - 3, bh);
      ctx.globalAlpha = 0.75; ctx.fillStyle = PAL.parchment2;
      ctx.fillRect(x + 3, y + 70 - bh, bw - 9, 3);
      ctx.globalAlpha = 1;
      x += bw; i++;
    }
    ctx.fillStyle = "#3d2817"; ctx.fillRect(0, y + 64, W, 7);
  }
  ctx.fillStyle = "rgba(10,5,20,.55)"; ctx.fillRect(0, 292, W, H - 292);
  // Floorboards and the great reading rug the fight happens on.
  ctx.strokeStyle = "rgba(242,181,68,.13)"; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 306 + i * 38); ctx.lineTo(W, 306 + i * 38); ctx.stroke(); }
  if (S.screen === "combat") {
    ctx.fillStyle = "rgba(146,44,72,.5)";
    ctx.beginPath(); ctx.ellipse(760, 290, 440, 27, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(242,181,68,.55)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(760, 290, 440, 27, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(242,181,68,.3)";
    ctx.beginPath(); ctx.ellipse(760, 290, 396, 20, 0, 0, 7); ctx.stroke();
  }
  // Hanging lanterns on chains, swaying gently over the aisles.
  for (const lx of [92, 470, 1000]) {
    const sway = Math.sin(S.time * 1.3 + lx) * 5;
    const glow = ctx.createRadialGradient(lx + sway, 104, 4, lx + sway, 104, 74);
    glow.addColorStop(0, "rgba(255,196,96,.5)"); glow.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx + sway, 104, 74, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(20,12,30,.9)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(lx, 46); ctx.lineTo(lx + sway, 84); ctx.stroke();
    rr(lx + sway - 14, 84, 28, 38, 7); ctx.fillStyle = "#3a2a12"; ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.8; ctx.stroke();
    rr(lx + sway - 9, 89, 18, 28, 5); ctx.fillStyle = "#ffcf7a"; ctx.fill();
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath(); ctx.ellipse(lx + sway, 103, 4.5, 8 + Math.sin(S.time * 8 + lx) * 1.4, 0, 0, 7); ctx.fill();
  }
  // Drifting embers.
  for (let i = 0; i < 42; i++) {
    const ex = (i * 197 + S.time * (12 + i % 5 * 4)) % W;
    const ey = 70 + ((i * 89 + Math.sin(S.time * 0.8 + i) * 18 + 240) % 230);
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(S.time * 2 + i * 1.7);
    ctx.fillStyle = PAL.ember2; ctx.beginPath(); ctx.arc(ex, ey, 2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(640, 220, 260, 640, 240, 760);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(5,2,14,.07)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function topBar() {
  ctx.fillStyle = "rgba(16,9,30,.92)"; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = PAL.gold; ctx.fillRect(0, 46, W, 2);
  ctx.shadowColor = PAL.gold; ctx.shadowBlur = 14;
  text("EMBER ATLAS", 18, 24, 21, PAL.gold, "left"); ctx.shadowBlur = 0;
  if (!S.run) return;
  const r = S.run;
  text(`♥ ${r.hp}/${r.maxHp}`, 250, 24, 19, r.hp <= 18 ? PAL.rose : PAL.text, "left", 700, "Verdana, sans-serif");
  text(`◆ ${r.gold} gold`, 390, 24, 18, PAL.gold, "left", 700, "Verdana, sans-serif");
  text(`Floor ${Math.max(1, r.floor + 1)}/9`, 540, 24, 18, PAL.dim, "left", 700, "Verdana, sans-serif");
  text(`Deck ${r.deck.length}`, 665, 24, 18, PAL.sky, "left", 700, "Verdana, sans-serif");
  zone(655, 4, 100, 38, "deck");
  text(`Seed ${S.seed}`, 762, 24, 13, PAL.dim, "left", 600, "Verdana, sans-serif");
  // Named relic chips: the build so far, readable at a glance.
  let x = 838;
  for (const id of r.relics.slice(0, 4)) {
    const label = `${RELICS[id].icon} ${RELICS[id].name.split(" ")[0]}`;
    rr(x, 8, 70, 30, 8); ctx.fillStyle = PAL.panel2; ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.5; ctx.stroke();
    text(label, x + 35, 24, 12.5, PAL.gold, "center", 700, "Verdana, sans-serif");
    x += 76;
  }
  if (r.relics.length > 4) text(`+${r.relics.length - 4}`, x + 8, 24, 14, PAL.gold, "left", 700, "Verdana, sans-serif");
  text("D deck · M mute", 1262, 24, 14, PAL.dim, "right", 600, "Verdana, sans-serif");
}
function hpBar(x, y, w, hp, maxHp, color = "#e6455a") {
  rr(x, y, w, 17, 8); ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) { rr(x + 2, y + 2, (w - 4) * frac, 13, 6); ctx.fillStyle = color; ctx.fill(); }
  text(`${hp}/${maxHp}`, x + w / 2, y + 9, 13, "#fff", "center", 800, "Verdana, sans-serif");
}

// ---------- characters ----------
function drawWren(x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const bob = Math.sin(S.time * 2.2) * 3;
  ctx.translate(0, bob);
  const glow = ctx.createRadialGradient(52, -6, 4, 52, -6, 132);
  glow.addColorStop(0, "rgba(255,190,90,.75)"); glow.addColorStop(1, "rgba(255,140,50,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(52, -6, 132, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(0, 92 - bob, 52, 11, 0, 0, 7); ctx.fill();
  // Cloak, scarf, head, hat.
  ctx.fillStyle = "#2e7f76";
  ctx.beginPath(); ctx.moveTo(-34, 90); ctx.quadraticCurveTo(-40, 0, -14, -34); ctx.lineTo(20, -34);
  ctx.quadraticCurveTo(42, 10, 36, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#25665e"; ctx.beginPath(); ctx.moveTo(-34, 90); ctx.quadraticCurveTo(-6, 30, 4, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.ember; rr(-18, -40, 42, 15, 7); ctx.fill();
  ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(2, -58, 19, 0, 7); ctx.fill();
  ctx.fillStyle = "#4a2c17"; ctx.beginPath(); ctx.arc(-4, -66, 17, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = "#173f3a"; ctx.beginPath(); ctx.ellipse(2, -74, 30, 8, 0, 0, 7); ctx.fill();
  rr(-13, -96, 30, 24, 6); ctx.fillStyle = "#1d524b"; ctx.fill();
  ctx.fillStyle = PAL.gold; ctx.fillRect(-13, -78, 30, 5);
  ctx.fillStyle = "#241737"; ctx.beginPath(); ctx.arc(9, -57, 2.6, 0, 7); ctx.fill();
  // Face, hair bun, satchel with a map scroll, belt and boots: Wren
  // is a person with a job, not a robe with a lantern.
  ctx.beginPath(); ctx.arc(-6, -57, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a4a2a"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(2, -50, 6, 0.25, Math.PI - 0.6); ctx.stroke();
  ctx.fillStyle = "rgba(255,120,140,.55)";
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(2 + s * 12, -52, 5, 3.4, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#4a2c17"; ctx.beginPath(); ctx.arc(-15, -80, 9, 0, 7); ctx.fill();
  ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(-15, -80, 3.4, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(16, 34); ctx.stroke();
  rr(-40, 26, 34, 30, 6); ctx.fillStyle = "#7a4a22"; ctx.fill();
  ctx.strokeStyle = "#4a2c10"; ctx.lineWidth = 2; ctx.stroke();
  rr(-40, 26, 34, 12, 6); ctx.fillStyle = "#96602e"; ctx.fill();
  ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(-23, 41, 4, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(-34, 18); ctx.rotate(-0.5);
  rr(-5, -22, 11, 30, 5); ctx.fillStyle = PAL.parchment; ctx.fill();
  ctx.strokeStyle = "#b89a5e"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = PAL.rose; ctx.beginPath(); ctx.arc(0, -14, 3, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#3a2a12"; ctx.fillRect(-26, 84, 20, 10); ctx.fillRect(8, 84, 20, 10);
  ctx.fillStyle = "rgba(255,246,224,.85)";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-18 + i * 13, 58 + (i % 2) * 14, 2, 0, 7); ctx.fill(); }
  // Arm + lantern.
  ctx.strokeStyle = "#2e7f76"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(22, -18); ctx.lineTo(50, -16); ctx.stroke();
  ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(50, -16); ctx.lineTo(52, -30); ctx.stroke();
  rr(38, -30, 28, 42, 6); ctx.fillStyle = "#3a2a12"; ctx.fill();
  rr(42, -25, 20, 32, 4); ctx.fillStyle = "#ffcf7a"; ctx.fill();
  ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.ellipse(52, -9, 6, 10 + Math.sin(S.time * 9) * 1.6, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function drawEnemy(e, x, y, r) {
  const bob = Math.sin(S.time * 2 + x * 0.01) * 4;
  const lungeX = -Math.sin(Math.min(1, e.lunge) * Math.PI) * 26;
  ctx.save(); ctx.translate(x + lungeX, y + bob);
  ctx.fillStyle = "rgba(0,0,0,.42)"; ctx.beginPath(); ctx.ellipse(0, r + 26 - bob, r * 0.95, 11, 0, 0, 7); ctx.fill();
  const body = e.flash > 0.4 ? "#ffffff" : e.hue;
  ctx.fillStyle = body; ctx.strokeStyle = "rgba(20,10,35,.85)"; ctx.lineWidth = 2.9;
  const eye = (ex, ey, s = 5) => {
    s *= 1.22;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, s + 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c1030"; ctx.beginPath(); ctx.arc(ex - 2, ey, s, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex - 3.5, ey - 2.5, Math.max(1.4, s * 0.32), 0, 7); ctx.fill();
  };
  if (e.shape === "wisp") {
    ctx.beginPath(); ctx.moveTo(0, -r * 1.25);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.2, r * 0.62, r * 0.72);
    ctx.quadraticCurveTo(r * 0.3, r * 0.4, 0, r * 0.95);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.4, -r * 0.62, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, 0, -r * 1.25); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe3a3"; ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 0.34, r * 0.45, 0, 0, 7); ctx.fill();
    eye(-13, -12); eye(13, -12);
  } else if (e.shape === "rat") {
    ctx.strokeStyle = "#a9744f"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(r * 0.8, r * 0.5); ctx.quadraticCurveTo(r * 1.5, r * 0.7, r * 1.35, -r * 0.3); ctx.stroke();
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 0.95, r * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-r * 0.72, -r * 0.18, r * 0.45, 0, 7); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-r * 0.72 + s * 16, -r * 0.62, 13, 0, 7); ctx.fillStyle = "#e8a7b8"; ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = "#ff8fa3"; ctx.beginPath(); ctx.arc(-r * 1.14, -r * 0.05, 6, 0, 7); ctx.fill();
    eye(-r * 0.82, -r * 0.28, 4.5);
    ctx.fillStyle = PAL.ember; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 18, -r * 0.28); ctx.lineTo(-12 + i * 18, -r * 0.72); ctx.lineTo(-4 + i * 18, -r * 0.24); ctx.fill(); }
  } else if (e.shape === "moth" || e.shape === "bat") {
    const flap = Math.sin(S.time * 7 + x) * 0.35;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1); ctx.rotate(-flap * 0.6);
      ctx.fillStyle = body; ctx.globalAlpha = 0.92;
      ctx.beginPath(); ctx.ellipse(r * 0.85, -r * 0.25, r * 0.85, r * 0.42, -0.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(r * 0.7, r * 0.35, r * 0.6, r * 0.3, 0.6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.restore();
    }
    ctx.fillStyle = e.shape === "bat" ? "#3a4a7a" : "#6e5aa8";
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.42, r * 0.78, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (e.shape === "bat") for (const s of [-1, 1]) { ctx.fillStyle = "#3a4a7a"; ctx.beginPath(); ctx.moveTo(s * 12, -r * 0.62); ctx.lineTo(s * 24, -r * 1.05); ctx.lineTo(s * 30, -r * 0.5); ctx.fill(); }
    else { ctx.strokeStyle = PAL.parchment; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, -r * 0.7); ctx.quadraticCurveTo(s * 30, -r * 1.1, s * 42, -r * 0.85); ctx.stroke(); } }
    eye(-11, -r * 0.35, 4.5); eye(11, -r * 0.35, 4.5);
  } else if (e.shape === "golem") {
    rr(-r * 0.72, -r * 0.55, r * 1.44, r * 1.35, 14); ctx.fill(); ctx.stroke();
    rr(-r * 0.42, -r * 1.05, r * 0.84, r * 0.62, 10); ctx.fillStyle = e.flash > 0.4 ? "#fff" : "#5da854"; ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { rr(s * r * 0.95 - 15, -r * 0.4, 30, r * 1.05, 12); ctx.fillStyle = body; ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = "rgba(20,40,20,.55)";
    for (let i = 0; i < 5; i++) ctx.fillRect(-r * 0.6 + i * 22, -r * 0.2 + (i % 2) * 26, 16, 5);
    eye(-13, -r * 0.74, 4.5); eye(13, -r * 0.74, 4.5);
    ctx.fillStyle = PAL.ember; ctx.beginPath(); ctx.arc(0, r * 0.18, 12 + Math.sin(S.time * 5) * 2, 0, 7); ctx.fill();
  } else if (e.shape === "sphinx") {
    // Lion body, folded paws, striped headdress: she asks riddles
    // about the catalogue and eats wrong answers.
    ctx.beginPath(); ctx.ellipse(6, r * 0.42, r * 0.98, r * 0.52, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) {
      rr(-r * 0.72 + s * 6, r * 0.66, r * 0.62, 17, 8); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
      ctx.fillStyle = PAL.parchment;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.7 + i * 12, r * 0.66 + 15); ctx.lineTo(-r * 0.66 + i * 12, r * 0.66 + 24); ctx.lineTo(-r * 0.58 + i * 12, r * 0.66 + 15); ctx.fill(); }
    }
    ctx.strokeStyle = body; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(r * 0.95, r * 0.5); ctx.quadraticCurveTo(r * 1.4, r * 0.2, r * 1.25, -r * 0.35); ctx.stroke();
    ctx.fillStyle = PAL.ember; ctx.beginPath(); ctx.arc(r * 1.25, -r * 0.42, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.52, r * 0.44, 0, 7); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#2e5a8a" : PAL.gold;
      ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 1.02);
      ctx.lineTo(-r * 0.42 - r * 0.55 + i * r * 0.27, -r * 0.18);
      ctx.lineTo(-r * 0.42 - r * 0.42 + i * r * 0.27, -r * 0.18); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.5, r * 0.36, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.94, 7, 0, 7); ctx.fill();
    eye(-r * 0.42 - 11, -r * 0.54, 4); eye(-r * 0.42 + 11, -r * 0.54, 4);
    ctx.strokeStyle = "#8a4a2a"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.38, 7, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (e.shape === "knight") {
    // Rustbound Knight: plumed helm, tower shield, notched sword.
    ctx.strokeStyle = "#c8d4e4"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.1); ctx.lineTo(-r * 1.25, -r * 0.75); ctx.stroke();
    ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-r * 0.72, -r * 0.22); ctx.lineTo(-r * 0.4, r * 0.02); ctx.stroke();
    rr(-r * 0.52, -r * 0.25, r * 1.04, r * 1.1, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7a8aa4";
    for (let i = 0; i < 3; i++) ctx.fillRect(-r * 0.52, -r * 0.02 + i * 24, r * 1.04, 5);
    ctx.beginPath(); ctx.arc(0, -r * 0.62, r * 0.46, Math.PI, 0); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    rr(-r * 0.46, -r * 0.66, r * 0.92, r * 0.42, 8); ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#140b24"; rr(-r * 0.34, -r * 0.56, r * 0.68, 9, 4); ctx.fill();
    ctx.fillStyle = "#ffd166";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 13, -r * 0.56 + 4.5, 3.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = PAL.rose;
    ctx.beginPath(); ctx.moveTo(0, -r * 1.08);
    ctx.quadraticCurveTo(r * 0.75, -r * 1.3, r * 0.95, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.45, -r * 0.95, 0, -r * 0.88); ctx.closePath(); ctx.fill();
    rr(r * 0.42, -r * 0.3, r * 0.72, r * 1.2, 12); ctx.fillStyle = "#5a6e8c"; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3;
    rr(r * 0.5, -r * 0.22, r * 0.56, r * 1.04, 9); ctx.stroke();
    text("♞", r * 0.78, r * 0.3, 34, PAL.gold);
  } else if (e.shape === "boss") {
    // A giant living index tome: cover, pages, tabs and one great eye.
    rr(-r * 0.95, -r * 1.05, r * 1.9, r * 2.1, 16); ctx.fillStyle = "#6e2434"; ctx.fill(); ctx.stroke();
    rr(-r * 0.8, -r * 0.92, r * 1.6, r * 1.84, 10); ctx.fillStyle = PAL.parchment; ctx.fill();
    ctx.fillStyle = "rgba(120,90,50,.5)";
    for (let i = 0; i < 6; i++) ctx.fillRect(-r * 0.62, -r * 0.62 + i * 20, r * 1.24 - (i % 3) * 26, 5);
    const tabCols = [PAL.rose, PAL.gold, PAL.teal, PAL.violet];
    tabCols.forEach((c, i) => { ctx.fillStyle = c; rr(r * 0.88, -r * 0.85 + i * 34, 26, 22, 5); ctx.fill(); });
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, -r * 0.18, 34, 24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#7a1f2e"; ctx.beginPath(); ctx.arc(-6, -r * 0.18, 14, 0, 7); ctx.fill();
    ctx.fillStyle = "#140b24"; ctx.beginPath(); ctx.arc(-6, -r * 0.18, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = "#6e2434"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.9, r * 0.2); ctx.quadraticCurveTo(s * r * 1.45, r * 0.55, s * r * 1.3, r * 0.95); ctx.stroke(); }
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.moveTo(-30, -r * 1.05); ctx.lineTo(-18, -r * 1.38); ctx.lineTo(-4, -r * 1.12); ctx.lineTo(8, -r * 1.42); ctx.lineTo(20, -r * 1.12); ctx.lineTo(32, -r * 1.34); ctx.lineTo(34, -r * 1.02); ctx.closePath(); ctx.fill();
  } else { // fiend
    ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.85); ctx.quadraticCurveTo(-r * 0.85, -r * 0.5, 0, -r * 0.78);
    ctx.quadraticCurveTo(r * 0.85, -r * 0.5, r * 0.7, r * 0.85);
    ctx.quadraticCurveTo(r * 0.3, r * 0.55, 0, r * 0.9); ctx.quadraticCurveTo(-r * 0.3, r * 0.55, -r * 0.7, r * 0.85);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.parchment;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.42, -r * 0.62); ctx.quadraticCurveTo(s * r * 0.85, -r * 1.15, s * r * 0.95, -r * 0.55); ctx.quadraticCurveTo(s * r * 0.62, -r * 0.72, s * r * 0.42, -r * 0.62); ctx.fill(); }
    eye(-15, -r * 0.22); eye(15, -r * 0.22);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 16, r * 0.18); ctx.lineTo(-16 + i * 16, r * 0.42); ctx.lineTo(-8 + i * 16, r * 0.18); ctx.fill(); }
  }
  // Painted shading, rim light, cheeks and sparkles (evolved v2 detail).
  const shade = ctx.createLinearGradient(0, -r * 1.3, 0, r * 1.1);
  shade.addColorStop(0, "rgba(255,255,255,.34)"); shade.addColorStop(0.45, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(10,4,26,.38)");
  ctx.fillStyle = shade; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 1.02, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,200,.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 1.02, 0, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  ctx.fillStyle = "rgba(255,120,140,.5)";
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.42, r * 0.16, r * 0.16, r * 0.09, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 5; i++) {
    const sx = Math.sin(i * 2.4 + r) * r * 0.55, sy = -r * 0.5 + (i % 3) * r * 0.34;
    ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 7); ctx.fill();
  }
  // Props: every kind wears its job — glasses, scarf, moss, bandana.
  if (e.shape === "fiend") {
    ctx.strokeStyle = "#241737"; ctx.lineWidth = 3;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 15, -r * 0.22, 13, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-2, -r * 0.22); ctx.lineTo(2, -r * 0.22); ctx.stroke();
    rr(-24, r * 0.52, 48, 34, 5); ctx.fillStyle = "#2e5a8a"; ctx.fill();
    ctx.fillStyle = PAL.parchment; ctx.fillRect(-20, r * 0.52 + 5, 40, 24);
    ctx.fillStyle = "rgba(90,60,30,.7)";
    for (let i = 0; i < 3; i++) ctx.fillRect(-16, r * 0.52 + 10 + i * 7, 32 - i * 7, 3);
  } else if (e.shape === "moth") {
    ctx.fillStyle = PAL.rose; rr(-20, r * 0.18, 40, 13, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, r * 0.3); ctx.lineTo(30, r * 0.72); ctx.lineTo(16, r * 0.78); ctx.lineTo(4, r * 0.36); ctx.closePath(); ctx.fill();
  } else if (e.shape === "golem") {
    ctx.fillStyle = "#4a8a3e";
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-r * 0.5 + i * 20, -r * 0.62 + (i % 2) * 8, 11, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#ff9ec4";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(r * 0.42 + Math.cos(i * 1.26) * 7, -r * 0.78 + Math.sin(i * 1.26) * 7, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = PAL.gold; ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.78, 4, 0, 7); ctx.fill();
  } else if (e.shape === "rat") {
    ctx.fillStyle = PAL.teal;
    ctx.beginPath(); ctx.arc(-r * 0.72, -r * 0.3, r * 0.44, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.52); ctx.lineTo(-r * 0.05, -r * 0.78); ctx.lineTo(-r * 0.22, -r * 0.34); ctx.closePath(); ctx.fill();
  } else if (e.shape === "bat") {
    ctx.fillStyle = PAL.gold;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, r * 0.32); ctx.lineTo(s * 20, r * 0.2); ctx.lineTo(s * 20, r * 0.46); ctx.closePath(); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, r * 0.33, 5, 0, 7); ctx.fill();
  } else if (e.shape === "wisp") {
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.moveTo(-17, -r * 1.02); ctx.lineTo(-11, -r * 1.3); ctx.lineTo(-3, -r * 1.08);
    ctx.lineTo(4, -r * 1.34); ctx.lineTo(11, -r * 1.08); ctx.lineTo(18, -r * 1.26); ctx.lineTo(18, -r * 0.98);
    ctx.closePath(); ctx.fill();
  } else if (e.shape === "boss") {
    ctx.fillStyle = PAL.rose;
    ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.72); ctx.lineTo(-r * 0.34, r * 0.72);
    ctx.lineTo(-r * 0.48, r * 1.24); ctx.lineTo(-r * 0.62, r * 1.05); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---------- cards ----------
export function drawCard(x, y, w, h, inst, opts = {}) {
  const card = cardView(inst);
  const col = TYPE_COLOR[card.type];
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(x, y, w, h, 13); ctx.fillStyle = PAL.parchment; ctx.fill();
  ctx.shadowBlur = 0;
  // Rarity frame: gold for rare, teal for uncommon, worn tan common.
  const rarityCol = RARITY_COLOR[card.rarity] || "#8a6420";
  rr(x, y, w, h, 13); ctx.strokeStyle = opts.glow ? "#ffffff" : rarityCol;
  ctx.lineWidth = opts.glow ? 4.5 : card.rarity === "rare" ? 4 : 2.5; ctx.stroke();
  if (card.rarity === "rare") {
    rr(x + 5, y + 5, w - 10, h - 10, 10);
    ctx.strokeStyle = "rgba(242,181,68,.55)"; ctx.lineWidth = 1.6; ctx.stroke();
  }
  rr(x + 6, y + 6, w - 12, 34, 9); ctx.fillStyle = col; ctx.fill();
  rr(x + 6, y + 6, w - 12, 15, 7); ctx.fillStyle = "rgba(255,255,255,.38)"; ctx.fill();
  const nameSize = card.name.length > 16 ? 13 : w > 170 ? 18 : 15.5;
  text(card.name + (card.up ? "+" : ""), x + w / 2 + 8, y + 24, nameSize, "#241737");
  // Cost orb.
  ctx.beginPath(); ctx.arc(x + 4, y + 4, 19, 0, 7); ctx.fillStyle = PAL.gold; ctx.fill();
  ctx.strokeStyle = "#8a6420"; ctx.lineWidth = 2.5; ctx.stroke();
  text(String(card.cost), x + 4, y + 5, 21, "#3a2408", "center", 800, "Verdana, sans-serif");
  // Painted art window: a little scene per type behind the icon —
  // sunburst for attacks, shield arcs for skills, moon for powers.
  const artY = y + 44, artH = h > 180 ? 78 : 44;
  const art = ctx.createLinearGradient(x, artY, x, artY + artH);
  art.addColorStop(0, col); art.addColorStop(1, "#241737");
  rr(x + 10, artY, w - 20, artH, 9); ctx.fillStyle = art; ctx.fill();
  ctx.save();
  rr(x + 10, artY, w - 20, artH, 9); ctx.clip();
  ctx.fillStyle = "rgba(255,246,224,.9)";
  for (let i = 0; i < 7; i++) ctx.fillRect(x + 18 + (i * 37) % (w - 36), artY + 6 + (i * 23) % (artH - 14), 2.4, 2.4);
  if (card.type === "attack") {
    ctx.strokeStyle = "rgba(255,220,150,.75)"; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + Math.cos(a) * 24, artY + artH / 2 + Math.sin(a) * 18);
      ctx.lineTo(x + w / 2 + Math.cos(a) * 44, artY + artH / 2 + Math.sin(a) * 32);
      ctx.stroke();
    }
  } else if (card.type === "skill") {
    ctx.strokeStyle = "rgba(220,255,250,.7)"; ctx.lineWidth = 3;
    for (const rr2 of [20, 32, 44]) { ctx.beginPath(); ctx.arc(x + w / 2, artY + artH + 8, rr2 + 14, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  } else {
    ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(x + w - 34, artY + 18, 11, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + w - 28, artY + 14, 10, 0, 7); ctx.fill();
  }
  ctx.restore();
  rr(x + 10, artY, w - 20, artH, 9); ctx.strokeStyle = "rgba(90,60,10,.6)"; ctx.lineWidth = 1.8; ctx.stroke();
  text(card.icon, x + w / 2, artY + artH / 2 + 1, h > 180 ? 46 : 38, "#fff6e0");
  const labelY = artY + artH + 14;
  text(`${card.type.toUpperCase()} · ${card.rarity.toUpperCase()}`,
    x + w / 2, labelY, 11.5, card.rarity === "rare" ? "#a8741a" : "#8a6420", "center", 800, "Verdana, sans-serif");
  wrap(card.text, x + w / 2, labelY + 19, w - 22, 14, "#3a2a18", 17);
  if (opts.key) {
    rr(x + w - 30, y + h - 30, 24, 24, 7); ctx.fillStyle = "#241737"; ctx.fill();
    text(opts.key, x + w - 18, y + h - 17, 14, PAL.gold, "center", 800, "Verdana, sans-serif");
  }
  if (opts.dim) { rr(x, y, w, h, 13); ctx.fillStyle = "rgba(20,12,35,.55)"; ctx.fill(); }
  ctx.restore();
  return { x, y: y - (opts.lift || 0), w, h };
}

// ---------- screens ----------
function drawCombat() {
  const c = S.combat, r = S.run;
  drawWren(215, 192, 1.02);
  rr(172, 66, 86, 28, 14); ctx.fillStyle = "rgba(16,9,30,.85)"; ctx.fill();
  text("Wren", 215, 81, 17, PAL.text);
  hpBar(140, 262, 150, r.hp, r.maxHp, "#43d8c3");
  if (c.block > 0) { rr(300, 236, 96, 30, 15); ctx.fillStyle = PAL.sky; ctx.fill(); text(`⛨ Block ${c.block}`, 348, 252, 15, "#10304a", "center", 800, "Verdana, sans-serif"); }
  if (c.weak > 0) { rr(128, 100, 174, 26, 13); ctx.fillStyle = "rgba(16,9,30,.85)"; ctx.fill(); text(`Weak ${c.weak} (hits -25%)`, 215, 114, 14, PAL.violet, "center", 700, "Verdana, sans-serif"); }
  // Battle log panel: proof the fight has history and systems.
  const logTitle = c.kind === "boss" ? `BOSS — PHASE ${c.bossPhase === 2 ? "II" : "I"} · Turn ${c.turn}`
    : c.kind === "elite" ? `ELITE — relic at stake · Turn ${c.turn}` : `FLOOR ${r.floor + 1} FIGHT · Turn ${c.turn}`;
  rr(320, 124, 252, 74, 12); ctx.fillStyle = "rgba(16,9,30,.82)"; ctx.fill();
  ctx.strokeStyle = c.kind === "elite" || c.kind === "boss" ? PAL.rose : PAL.line; ctx.lineWidth = 1.8; ctx.stroke();
  text(logTitle, 334, 140, 13.5, c.kind === "fight" ? PAL.dim : PAL.rose, "left", 800, "Verdana, sans-serif");
  const logLines = S.battleLog.length ? S.battleLog : ["Read the intents, then plan the turn."];
  logLines.forEach((line, i) => {
    text(line, 334, 160 + i * 17, 12.5, i === logLines.length - 1 ? PAL.text : PAL.dim, "left", 600, "Verdana, sans-serif");
  });
  const n = c.enemies.length;
  const xs = n === 1 ? [905] : n === 2 ? [745, 1025] : [650, 885, 1120];
  c.enemies.forEach((e, i) => {
    const x = xs[i], y = e.shape === "boss" ? 192 : 186, rad = (e.shape === "boss" ? 66 : 50) * 1.06;
    enemyPos.set(e, { x, y });
    if (e.hp <= 0) { text("✝ down", x, y, 20, PAL.dim); return; }
    if (i === c.target && n > 1) {
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(x, y + 4, rad + 24, rad + 30, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
    drawEnemy(e, x, y, rad);
    // Intent pill — the planning heart of the game, big and readable.
    const it = e.intent;
    const label = `${INTENT_LABEL[it.t]} ${it.n}`;
    rr(x - 68, 56, 136, 37, 17); ctx.fillStyle = INTENT_COLOR[it.t]; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.stroke();
    text((it.t === "atk" ? "⚔ " : it.t === "block" ? "⛨ " : it.t === "str" ? "▲ " : "▼ ") + label, x, 76, 22, "#241737", "center", 800, "Verdana, sans-serif");
    const nameW = e.shape === "boss" ? 250 : 170;
    rr(x - nameW / 2, 94, nameW, 27, 13); ctx.fillStyle = "rgba(16,9,30,.85)"; ctx.fill();
    text(e.name + (i === c.target && n > 1 ? "  ◎" : ""), x, 108, e.shape === "boss" ? 20 : 17, PAL.text);
    const status = [
      e.block ? `⛨${e.block}` : "", e.burn ? `Burn ${e.burn}` : "",
      e.vuln ? `Vuln ${e.vuln}` : "", e.weak ? `Weak ${e.weak}` : "", e.str ? `STR +${e.str}` : "",
    ].filter(Boolean).join("  ·  ");
    if (status) {
      const statusW = Math.max(120, status.length * 8.6 + 26);
      rr(x - statusW / 2, 234, statusW, 24, 12); ctx.fillStyle = "rgba(16,9,30,.88)"; ctx.fill();
      ctx.strokeStyle = PAL.ember; ctx.lineWidth = 1.5; ctx.stroke();
      text(status, x, 247, 14.5, PAL.ember2, "center", 700, "Verdana, sans-serif");
    }
    hpBar(x - 75, 262, 150, e.hp, e.maxHp);
    zone(x - rad - 16, 56, (rad + 16) * 2, 240, "target", i);
  });
  if (c.lastHit && c.enemies[c.lastHit.idx] && c.enemies[c.lastHit.idx].hp > 0) {
    const tx = xs[c.lastHit.idx] || 745;
    ctx.font = "800 34px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 6; ctx.strokeStyle = "rgba(20,10,35,.9)";
    ctx.strokeText(`-${c.lastHit.dmg}`, tx + 74, 152);
    ctx.fillStyle = "#ffd166"; ctx.fillText(`-${c.lastHit.dmg}`, tx + 74, 152);
    ctx.fillStyle = PAL.ember;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(tx + Math.cos(a) * (34 + i * 3), 170 + Math.sin(a) * (26 + i * 2), 3.2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  text(S.log, 468, 295, 14, PAL.dim, "left", 600, "Verdana, sans-serif");
  // Ember Chain meter under Wren: ignites on the 3rd card each turn.
  const chainLit = c.chain >= 3;
  rr(132, 282, 166, 24, 12);
  ctx.fillStyle = chainLit ? PAL.ember : "rgba(16,9,30,.85)"; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = chainLit ? 2.5 : 1.5; ctx.stroke();
  text(chainLit ? `🔥 CHAIN x${c.chain}  +${chainBonus()} DMG` : `Chain x${c.chain} — 3 to ignite`,
    215, 295, 13.5, chainLit ? "#2a1608" : PAL.dim, "center", 800, "Verdana, sans-serif");
  if (c.powers.length) {
    const powerIcons = { drawTurn: "↻", burnTurn: "♨", burnTurn2: "♨♨", blockTurn: "☀", phoenix: "♜" };
    rr(306, 282, 150, 24, 12); ctx.fillStyle = "rgba(58,40,96,.9)"; ctx.fill();
    ctx.strokeStyle = PAL.violet; ctx.lineWidth = 1.5; ctx.stroke();
    text(`POWERS ${c.powers.map((p) => powerIcons[p] || "✦").join(" ")}`, 381, 295, 13, PAL.text, "center", 800, "Verdana, sans-serif");
  }
  // Incoming-damage warning: the planning number, impossible to miss.
  const incoming = incomingDamage();
  if (incoming > 0) {
    const leak = Math.max(0, incoming - c.block);
    rr(958, 282, 308, 26, 13);
    ctx.fillStyle = leak > 0 ? "rgba(122,36,56,.92)" : "rgba(30,90,80,.92)"; ctx.fill();
    ctx.strokeStyle = leak > 0 ? PAL.rose : PAL.teal; ctx.lineWidth = 2; ctx.stroke();
    text(leak > 0 ? `⚠ Incoming ${incoming} — ${leak} leaks past Block ${c.block}`
      : `✓ Incoming ${incoming} — fully blocked`,
      1112, 296, 14, PAL.text, "center", 800, "Verdana, sans-serif");
  }
  // Potion belt: two bottles, click or Q/W, free action.
  r.potions.forEach((id, i) => {
    const bx = 14 + i * 50, by = 284;
    rr(bx, by, 42, 46, 10);
    ctx.fillStyle = id ? "rgba(16,9,30,.88)" : "rgba(16,9,30,.45)"; ctx.fill();
    ctx.strokeStyle = id ? POTIONS[id].color : PAL.line; ctx.lineWidth = 2; ctx.stroke();
    if (id) {
      ctx.fillStyle = POTIONS[id].color;
      ctx.beginPath(); ctx.moveTo(bx + 16, by + 7); ctx.lineTo(bx + 26, by + 7);
      ctx.lineTo(bx + 31, by + 21); ctx.quadraticCurveTo(bx + 36, by + 39, bx + 21, by + 41);
      ctx.quadraticCurveTo(bx + 6, by + 39, bx + 11, by + 21); ctx.closePath(); ctx.fill();
      text(POTIONS[id].icon, bx + 21, by + 30, 14, "#fff", "center", 800, "Verdana, sans-serif");
      zone(bx, by, 42, 46, "potion", i);
    } else text("·", bx + 21, by + 24, 18, PAL.dim);
    text(i === 0 ? "Q" : "W", bx + 36, by + 9, 10, PAL.dim, "center", 800, "Verdana, sans-serif");
  });
  // Energy orb + pips.
  ctx.beginPath(); ctx.arc(80, 378, 37, 0, 7); ctx.fillStyle = PAL.gold; ctx.fill();
  ctx.strokeStyle = "#fff0c0"; ctx.lineWidth = 3; ctx.stroke();
  text(`${c.energy}/${c.maxEnergy}`, 80, 372, 24, "#3a2408", "center", 800, "Verdana, sans-serif");
  text("ENERGY", 80, 395, 11, "#3a2408", "center", 800, "Verdana, sans-serif");
  for (let i = 0; i < c.maxEnergy; i++) {
    ctx.beginPath(); ctx.arc(42 + i * 24, 428, 9, 0, 7);
    ctx.fillStyle = i < c.energy ? PAL.ember : "rgba(255,255,255,.18)"; ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.5; ctx.stroke();
  }
  text(`Draw ${c.drawPile.length}`, 78, 458, 14, PAL.sky, "center", 700, "Verdana, sans-serif");
  text(`Discard ${c.discard.length} · Exhaust ${c.exhaust.length}`, 1180, 458, 14, PAL.dim, "center", 700, "Verdana, sans-serif");
  button(1128, 322, 138, 56, "END TURN ▸", "endTurn", null, PAL.ember, 19);
  text("key E", 1197, 394, 13, PAL.dim, "center", 600, "Verdana, sans-serif");
  // Hand of cards, snapping in with a stagger.
  const sig = c.hand.map((h) => h.id + (h.up ? "+" : "")).join(",");
  if (sig !== handSig) { handSig = sig; handBorn = S.time; }
  const cw = 150, ch = 156, gap = 12;
  const totalW = c.hand.length * cw + (c.hand.length - 1) * gap;
  c.hand.forEach((inst, i) => {
    const x = 640 - totalW / 2 + i * (cw + gap);
    const age = Math.min(1, Math.max(0, (S.time - handBorn - i * 0.05) / 0.28));
    const ease = 1 - Math.pow(1 - age, 3);
    const hov = S.hover && S.hover.action === "card" && S.hover.data === i;
    const card = cardView(inst);
    const mid = (c.hand.length - 1) / 2;
    const arcLift = 3 * (1 - Math.abs(i - mid) / Math.max(1, mid));
    ctx.save(); ctx.translate(x + cw / 2, 472);
    ctx.rotate((i - mid) * 0.9 * Math.PI / 180);
    ctx.translate(-(x + cw / 2), -472);
    drawCard(x, 313 + (1 - ease) * 60 - arcLift, cw, ch, inst, {
      key: String(i + 1), lift: hov ? 22 : 0, glow: hov, dim: card.cost > c.energy,
    });
    ctx.restore();
    zone(x, 313, cw, ch, "card", i);
  });
  if (!c.hand.length) text("Hand empty — end the turn (E).", 640, 380, 19, PAL.dim);
}
function drawMap() {
  const r = S.run;
  text("THE ASHEN ARCHIVE — choose your road", 640, 74, 28, PAL.parchment);
  text(S.log, 640, 104, 15.5, PAL.dim, "center", 600, "Verdana, sans-serif");
  const reach = reachableNodes(r);
  // Edges first, under the nodes: the road runs left to right to the boss.
  for (let f = 0; f < 8; f++) for (const node of r.map[f]) for (const ei of node.edges) {
    const up = r.map[f + 1][ei];
    const hot = reach.includes(up) && (r.floor === f || r.floor < 0);
    ctx.strokeStyle = hot ? PAL.gold : "rgba(205,189,232,.35)";
    ctx.lineWidth = hot ? 4.5 : 2.5; ctx.setLineDash(hot ? [] : [6, 7]);
    ctx.beginPath(); ctx.moveTo(node.x + 28, node.y); ctx.lineTo(up.x - 28, up.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let f = 0; f < 9; f++) {
    text(f === 8 ? "BOSS" : `Floor ${f + 1}`, r.map[f][0].x, 428, 15, f === 8 ? PAL.rose : PAL.dim);
    for (const node of r.map[f]) {
      const isReach = reach.includes(node);
      const isHere = r.floor === f && r.nodeIdx === node.idx;
      const pulse = isReach ? 3 + Math.sin(S.time * 4) * 2 : 0;
      const rad = node.kind === "boss" ? 40 : 27;
      ctx.beginPath(); ctx.arc(node.x, node.y, rad + pulse, 0, 7);
      ctx.fillStyle = node.kind === "boss" ? "#7a2438" : isHere ? PAL.teal : isReach ? PAL.panel2 : "rgba(46,31,71,.8)";
      ctx.fill();
      ctx.strokeStyle = isReach ? PAL.gold : node.visited ? PAL.teal : PAL.line;
      ctx.lineWidth = isReach ? 4 : 2; ctx.stroke();
      text(ROOM_ICON[node.kind], node.x, node.y - 4, node.kind === "boss" ? 36 : 23, node.visited && !isHere ? PAL.teal : PAL.parchment);
      rr(node.x - 40, node.y + rad + 4, 80, 21, 10); ctx.fillStyle = "rgba(16,9,30,.85)"; ctx.fill();
      text(ROOM_LABEL[node.kind], node.x, node.y + rad + 15, 13.5, isReach ? PAL.gold : PAL.dim, "center", 700, "Verdana, sans-serif");
      if (node.visited) text("✓", node.x + rad - 2, node.y - rad + 2, 18, PAL.teal, "center", 800, "Verdana, sans-serif");
      if (isReach) zone(node.x - 46, node.y - 46, 92, 110, "node", node);
    }
  }
  drawWren(72, 268, 0.66);
  text("Wren", 72, 350, 15, PAL.dim);
  // Legend strip along the bottom.
  const legend = [["fight", "cards + gold"], ["elite", "relic + gold"], ["event", "a choice"], ["rest", "heal / upgrade"], ["treasure", "gold + relic"], ["boss", "end the run"]];
  legend.forEach(([kind, note], i) => {
    const x = 240 + i * 182;
    text(`${ROOM_ICON[kind]} ${ROOM_LABEL[kind]} · ${note}`, x, 458, 13.5, PAL.parchment, "center", 700, "Verdana, sans-serif");
  });
}
function panelTitle(title, sub) {
  rr(240, 66, 800, 392, 20); ctx.fillStyle = "rgba(24,14,44,.93)"; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5; ctx.stroke();
  text(title, 640, 108, 32, PAL.parchment);
  if (sub) wrap(sub, 640, 146, 700, 16.5, PAL.dim, 21);
}
function drawReward() {
  const rw = S.reward;
  panelTitle("SPOILS OF THE PAGE", `Victory! +${rw.gold} gold${rw.relic ? `, the ${RELICS[rw.relic].name} relic` : ""}${rw.relic ? " and a potion" : ""}. Choose 1 card for your deck (${S.run.deck.length} cards) — elite spoils always offer a RARE — or skip.`);
  rw.choices.forEach((inst, i) => {
    const x = 640 - 330 + i * 228;
    const hov = S.hover && S.hover.action === "reward" && S.hover.data === i;
    drawCard(x, 186, 196, 218, inst, { key: String(i + 1), lift: hov ? 12 : 0, glow: hov });
    zone(x, 186, 196, 218, "reward", i);
  });
  button(1090, 330, 140, 52, "Skip ▸", "reward", -1, PAL.panel2, 18);
}
function drawRoom() {
  const r = S.room;
  if (r.kind === "rest") {
    panelTitle("☾ A READING NOOK", `Quiet shelves, a warm lamp. Heal ${r.heal} HP (30%), or upgrade a random card in your deck.`);
    drawWren(420, 268, 0.9);
    button(560, 216, 330, 58, `Rest — heal ${r.heal} HP`, "room", 0, PAL.teal, 20);
    button(560, 292, 330, 58, "Upgrade a card +", "room", 1, PAL.violet, 20);
  } else if (r.kind === "treasure") {
    panelTitle("◆ TREASURE", `The cache holds ${r.gold} gold${r.relic ? ` and the ${RELICS[r.relic].name}: ${RELICS[r.relic].text}` : ""}.`);
    ctx.fillStyle = "#7a4a22"; rr(545, 216, 190, 104, 14); ctx.fill();
    ctx.fillStyle = "#96602e"; rr(545, 216, 190, 40, 14); ctx.fill();
    ctx.fillStyle = PAL.gold; rr(624, 248, 32, 42, 7); ctx.fill();
    text("◆ ◆ ◆", 640, 344, 26, PAL.gold);
    button(565, 378, 150, 52, "Onward ▸", "leave", null, PAL.ember, 19);
  } else {
    panelTitle(`? ${r.title.toUpperCase()}`, r.text);
    r.choices.forEach((ch, i) => button(440, 216 + i * 82, 400, 60, ch.label, "room", i, i ? PAL.panel2 : PAL.ember, 19));
  }
}
function drawTitle() {
  drawWren(300, 238, 1.25);
  text("EMBER ATLAS", 760, 132, 64, PAL.parchment);
  text("A roguelike deckbuilder in the Ashen Archive", 760, 182, 21, PAL.gold);
  wrap("Wren the lantern-keeper charts a living library. Read every enemy intent, ignite the Ember Chain with 3 cards a turn, draft 1 of 3 cards after each fight, and climb 9 floors to bind The Unbound Index — or the ink takes you.", 760, 226, 620, 16.5, PAL.dim, 22);
  button(640, 316, 240, 60, "Begin the run ▸", "start", null, PAL.ember, 22);
  text("Mouse or keys 1–5 play cards · E ends turn · click an enemy to target · D views deck", 760, 410, 15, PAL.dim, "center", 600, "Verdana, sans-serif");
  text("22 cards · 9 enemy kinds · 6 relics · potions · Ember Chain · seeded runs replay identically", 760, 436, 15, PAL.dim, "center", 600, "Verdana, sans-serif");
}
function drawEnd(win) {
  panelTitle(win ? "♛ THE INDEX IS BOUND" : "✝ THE INK PREVAILS", S.endReason);
  drawWren(640, 262, 1.0);
  text(`Floors cleared: ${Math.max(0, S.run.floor + (win ? 1 : 0))}/9 · Fights won: ${S.run.fightsWon} · Deck: ${S.run.deck.length} cards · Gold: ${S.run.gold}`, 640, 372, 17, PAL.parchment, "center", 700, "Verdana, sans-serif");
  button(565, 396, 150, 50, "New run ▸", "start", null, PAL.ember, 19);
}
function drawDeckOverlay() {
  ctx.fillStyle = "rgba(10,5,22,.9)"; ctx.fillRect(0, 46, W, H - 46);
  text(`YOUR DECK — ${S.run.deck.length} cards (D or Esc to close)`, 640, 82, 25, PAL.parchment);
  const sorted = S.run.deck.slice().sort((a, b) => cardView(a).name.localeCompare(cardView(b).name));
  sorted.forEach((inst, i) => {
    const card = cardView(inst);
    const col = i % 4, row = Math.floor(i / 4);
    const x = 150 + col * 265, y = 118 + row * 34;
    if (y > 452) return;
    ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fillStyle = PAL.gold; ctx.fill();
    text(String(card.cost), x, y + 1, 15, "#3a2408", "center", 800, "Verdana, sans-serif");
    text(`${card.name}${card.up ? "+" : ""}`, x + 22, y, 16.5, TYPE_COLOR[card.type], "left", 700, "Verdana, sans-serif");
  });
  let y = 118 + Math.ceil(sorted.length / 4) * 34 + 16;
  for (const id of S.run.relics) { text(`${RELICS[id].icon} ${RELICS[id].name} — ${RELICS[id].text}`, 640, Math.min(y, 462), 15, PAL.gold, "center", 600, "Verdana, sans-serif"); y += 24; }
}
export function draw() {
  S.hitZones = [];
  ctx.save();
  if (trauma > 0) {
    const m = trauma * trauma * 11;
    ctx.translate((fxRand() - 0.5) * 2 * m, (fxRand() - 0.5) * 2 * m);
  }
  background();
  if (S.screen === "title") drawTitle();
  else if (S.screen === "combat") drawCombat();
  else if (S.screen === "map") drawMap();
  else if (S.screen === "reward") drawReward();
  else if (S.screen === "win") drawEnd(true);
  else if (S.screen === "lose") drawEnd(false);
  else drawRoom();
  if (S.overlay === "deck" && S.run) drawDeckOverlay();
  topBar();
  // Juice on top of everything.
  for (const p of particles) {
    ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = 1 - (f.t / f.life) ** 2;
    ctx.font = `800 ${f.size}px Verdana, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(20,10,35,.85)";
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
