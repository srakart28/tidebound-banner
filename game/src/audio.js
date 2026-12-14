// Synthesised WebAudio cues — no audio files, muted with M.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(330, 0.12, 'sine', 0.05, 120),
  hit: () => tone(180, 0.16, 'square', 0.07, -90),
  crit: () => { tone(880, 0.2, 'square', 0.07, -400); tone(1320, 0.24, 'triangle', 0.06); },
  miss: () => tone(520, 0.14, 'sine', 0.05, -260),
  heal: () => { tone(523, 0.16, 'sine', 0.06); setTimeout(() => tone(784, 0.2, 'sine', 0.06), 90); },
  wave: () => tone(220, 0.4, 'sawtooth', 0.04, 320),
  death: () => tone(140, 0.45, 'triangle', 0.09, -80),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.08), i * 130)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, 'triangle', 0.08), i * 160)),
  turn: () => tone(440, 0.09, 'triangle', 0.045),
};
