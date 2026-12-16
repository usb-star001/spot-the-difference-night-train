// audio.js — WebAudio sound effects for The Midnight Sleeper: a soft chime on
// each find (rising with the streak), a low buzz for a mistake, a sparkle for
// the hint, a small jingle for the win and a falling tone when time runs out.
// No audio files: every sound is a few oscillators, made on the spot.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + at);
  g.gain.setValueAtTime(gain, ac.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

export function playClick() {
  tone(620, 0, 0.07, 'triangle', 0.08);
}

export function playFound(streak = 1) {
  const base = 660 + Math.min(streak, 7) * 40;
  tone(base, 0, 0.16, 'sine', 0.16);
  tone(base * 1.335, 0.07, 0.22, 'sine', 0.14);
  tone(base * 2, 0.14, 0.18, 'triangle', 0.07);
}

export function playMistake() {
  tone(150, 0, 0.2, 'sawtooth', 0.1);
  tone(110, 0.05, 0.22, 'sawtooth', 0.08);
}

export function playHint() {
  tone(1180, 0, 0.12, 'sine', 0.1);
  tone(1560, 0.08, 0.14, 'sine', 0.1);
  tone(2090, 0.16, 0.2, 'triangle', 0.07);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.14));
  tone(1319, 0.48, 0.45, 'sine', 0.12);
}

export function playTimeUp() {
  tone(392, 0, 0.25, 'triangle', 0.13);
  tone(330, 0.18, 0.25, 'triangle', 0.13);
  tone(262, 0.36, 0.45, 'triangle', 0.13);
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}
