// Aurora Derby — synthesized WebAudio: kicks, whistles, post clang, crowd.
let ctx = null;
let crowdGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startCrowdBed();
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.035; return muted; }
export function isMuted() { return muted; }

function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = last * 0.94 + white * 0.06; data[i] = last * 3.2; }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 720; filter.Q.value = 0.45;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = muted ? 0 : 0.035;
  src.connect(filter).connect(crowdGain).connect(ctx.destination);
  src.start();
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}
function noiseBurst(dur, freq, gain) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}

export function playKick(power = 0.5) { tone(120 + power * 60, 0.12, 'sine', 0.22, 52); noiseBurst(0.05, 900, 0.08); }
export function playWhistle(long = false) {
  if (!ctx || muted) return;
  const blasts = long ? [0, 0.28, 0.56] : [0];
  for (const at of blasts) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square'; osc.frequency.value = 2350;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 42;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 320;
    lfo.connect(lfoGain).connect(osc.frequency);
    const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (long ? 0.24 : 0.3));
    osc.connect(g).connect(ctx.destination);
    osc.start(t); lfo.start(t); osc.stop(t + 0.34); lfo.stop(t + 0.34);
  }
}
export function playPostClang() { tone(1180, 0.5, 'triangle', 0.14, 1120); tone(1760, 0.34, 'sine', 0.07, 1690); }
export function playCrowdRoar(big = false) {
  if (!ctx || muted || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(big ? 0.30 : 0.16, t + 0.18);
  crowdGain.gain.exponentialRampToValueAtTime(0.035, t + (big ? 3.4 : 1.6));
  if (big) { tone(523, 0.5, 'triangle', 0.10); setTimeout(() => tone(659, 0.5, 'triangle', 0.10), 130); setTimeout(() => tone(784, 0.8, 'triangle', 0.12), 260); }
}
export function playTackle() { noiseBurst(0.14, 480, 0.20); tone(82, 0.16, 'sine', 0.20, 48); }
export function playBounce() { tone(96, 0.07, 'sine', 0.06, 60); }
export function playUiClick() { tone(660, 0.07, 'triangle', 0.08, 880); }
