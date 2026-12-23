// Synthesised sound for Moonberry Midnight GP: engine hum, drift hiss,
// item jingles, countdown beeps, a fanfare and a sleepy pentatonic music loop.
// Everything is WebAudio oscillators/noise — no audio files, no network.

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let driftGain = null;
let musicTimer = null;
let muted = false;
let step = 0;

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MELODY = [4, -1, 5, 4, 2, -1, 3, 2, 0, -1, 2, 3, 4, -1, -1, -1,
                4, -1, 5, 7, 5, 4, 3, 2, 3, -1, 2, 1, 0, -1, -1, -1];

function noiseBuffer() {
  const len = ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);

  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 55;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 520;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(master);
  engineOsc.start();

  const driftSrc = ctx.createBufferSource();
  driftSrc.buffer = noiseBuffer();
  driftSrc.loop = true;
  const driftFilter = ctx.createBiquadFilter();
  driftFilter.type = 'bandpass';
  driftFilter.frequency.value = 2400;
  driftGain = ctx.createGain();
  driftGain.gain.value = 0;
  driftSrc.connect(driftFilter).connect(driftGain).connect(master);
  driftSrc.start();

  musicTimer = setInterval(playMusicStep, 215);
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function playMusicStep() {
  if (!ctx || muted) return;
  const note = MELODY[step % MELODY.length];
  if (note >= 0) tone(SCALE[note], 0.34, 'triangle', 0.055);
  if (step % 8 === 0) tone(SCALE[0] / 2, 1.4, 'sine', 0.07);
  if (step % 8 === 4) tone(SCALE[3] / 2, 1.2, 'sine', 0.05);
  step++;
}

export function setEngine(speedPercent, drifting, racing) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + speedPercent * 165, t, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.028 + speedPercent * 0.035 : 0, t, 0.09);
  driftGain.gain.setTargetAtTime(drifting ? 0.05 : 0, t, 0.05);
}

export function beep(final) {
  tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.09);
}

export function pickupJingle() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, null, i * 0.06));
}

export function boostWhoosh() {
  tone(220, 0.55, 'sawtooth', 0.07, 980);
  tone(440, 0.55, 'triangle', 0.1, 1560, 0.03);
}

export function bumpThud() {
  tone(120, 0.18, 'sine', 0.22, 55);
}

export function spinWhistle() {
  tone(1200, 0.5, 'sine', 0.1, 300);
}

export function lapChime(finalLap) {
  const base = finalLap ? [659.25, 783.99, 1046.5, 1318.5] : [523.25, 783.99];
  base.forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.09));
}

export function fanfare() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach(
    (f, i) => tone(f, 0.42, 'triangle', 0.15, null, i * 0.14));
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
