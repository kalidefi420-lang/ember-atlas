// Ember Atlas — WebAudio synth blips, no audio files. Starts muted and
// only wakes on the first user interaction (autoplay policy friendly).
let ctx = null, muted = true;
export function wakeAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    muted = false;
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted || !ctx;
const NOTES = { play: 520, hit: 180, block: 300, heal: 660, coin: 880, turn: 440, win: 784, lose: 140, denied: 120, pick: 590 };
export function blip(kind) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = kind === "hit" || kind === "lose" ? "sawtooth" : "sine";
  const base = NOTES[kind] || 440;
  osc.frequency.setValueAtTime(base * (0.95 + Math.random() * 0.1), t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, base * 0.7), t + 0.14);
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.18);
}
