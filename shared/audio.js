/**
 * TAMBAYAN CASINO — Sound effects, made on the spot with the Web Audio API
 * (no sound files). Adapted from Classic Arcade. A game can add its own with
 * audio.register({ name(tools) { … } }).
 */
import { storage } from './storage.js';

let ctx = null;
let noiseBuffer = null;
let muted = storage.getSettings().muted;
let volume = storage.getSettings().volume;
let master = null;

function getAudioContextClass() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtx = getAudioContextClass();
  if (!AudioCtx) return null;
  try {
    ctx = new AudioCtx();
  } catch {
    return null;
  }
  // Every sound goes through one master gain, so the volume setting applies to all
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  return ctx;
}

function output(ac) {
  return master || ac.destination;
}

function getNoiseBuffer(ac) {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ac.sampleRate * 1.0);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playTone(ac, {
  type = 'sine',
  freq = 440,
  endFreq = null,
  start = 0,
  duration = 0.12,
  gain = 0.18,
  attack = 0.008,
  filterFreq = null,
}) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + Math.min(attack, duration * 0.4));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  if (filterFreq) {
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    osc.connect(filter);
    filter.connect(amp);
  } else {
    osc.connect(amp);
  }

  amp.connect(output(ac));
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Warm wooden marimba / kalimba voice (fundamental + gentle 2nd harmonic) */
function playMarimba(ac, freq, start = 0, duration = 0.16, gain = 0.16) {
  playTone(ac, {
    type: 'sine',
    freq,
    start,
    duration,
    gain,
    attack: 0.005,
  });
  playTone(ac, {
    type: 'triangle',
    freq: freq * 2,
    start,
    duration: duration * 0.45,
    gain: gain * 0.28,
    attack: 0.003,
    filterFreq: 2600,
  });
}

function playNoise(ac, {
  start = 0,
  duration = 0.1,
  gain = 0.15,
  filterType = 'bandpass',
  freq = 1200,
  endFreq = null,
  q = 1.2,
}) {
  const t0 = ac.currentTime + start;
  const src = ac.createBufferSource();
  src.buffer = getNoiseBuffer(ac);

  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, t0);
  if (endFreq !== null) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  filter.Q.setValueAtTime(q, t0);

  const amp = ac.createGain();
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.008, duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(output(ac));

  src.start(t0);
  src.stop(t0 + duration + 0.02);
}

const SOUNDS = {
  uiClick({ marimba }) {
    marimba(523.25, 0, 0.08, 0.13);
  },
  toggle({ tone }) {
    tone({ type: 'triangle', freq: 420, endFreq: 640, duration: 0.065, gain: 0.12, filterFreq: 1800 });
  },
  /** A clay chip landing on another */
  chip({ tone, noise }) {
    noise({ duration: 0.03, gain: 0.1, freq: 4200, q: 2 });
    tone({ type: 'triangle', freq: 2100, endFreq: 1500, duration: 0.05, gain: 0.07 });
    tone({ type: 'triangle', freq: 2500, endFreq: 1800, start: 0.045, duration: 0.045, gain: 0.05 });
  },
  chipsBack({ tone }) {
    for (let i = 0; i < 4; i++) tone({ type: 'triangle', freq: 1900 - i * 140, endFreq: 1300, start: i * 0.04, duration: 0.045, gain: 0.05 });
  },
  nope({ tone }) {
    tone({ freq: 190, endFreq: 140, duration: 0.12, gain: 0.12 });
  },
  /** Only played when the payout is bigger than the bet */
  win({ marimba }) {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => marimba(n, i * 0.085, 0.34, 0.16));
  },
  bigWin({ marimba }) {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1568].forEach((n, i) => marimba(n, i * 0.1, 0.45, 0.17));
  },
  refill({ marimba }) {
    [392, 523.25, 659.25].forEach((n, i) => marimba(n, i * 0.09, 0.3, 0.14));
  },
  cardDeal({ noise }) {
    noise({ duration: 0.07, gain: 0.12, filterType: 'bandpass', freq: 1800, endFreq: 900, q: 0.9 });
  },
  cardFlip({ tone, noise }) {
    noise({ duration: 0.05, gain: 0.1, freq: 2400, endFreq: 1400, q: 1.4 });
    tone({ type: 'triangle', freq: 880, endFreq: 1180, start: 0.01, duration: 0.04, gain: 0.05 });
  },
};

function tools(ac) {
  return {
    tone: (o) => playTone(ac, o),
    noise: (o) => playNoise(ac, o),
    marimba: (freq, start, duration, gain) => playMarimba(ac, freq, start, duration, gain),
  };
}

const HAPTICS = { win: [20, 40, 20], bigWin: [30, 40, 30, 40, 60], nope: 25 };

export function canVibrate() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function buzz(name) {
  if (!HAPTICS[name] || !canVibrate() || !storage.getSettings().vibrate) return;
  try {
    navigator.vibrate(HAPTICS[name]);
  } catch {
    // Some browsers refuse vibration without a recent tap
  }
}

export const audio = {
  register(sounds) {
    Object.assign(SOUNDS, sounds);
  },

  isMuted: () => muted,

  setMuted(value) {
    muted = Boolean(value);
    storage.setSettings({ muted });
  },

  setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
    storage.setSettings({ volume });
  },

  /** iPhones only allow sound after a tap */
  unlock() {
    const ac = ensureContext();
    if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  },

  play(name) {
    buzz(name);
    if (muted || !SOUNDS[name]) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state !== 'running') ac.resume().catch(() => {});
    try {
      SOUNDS[name](tools(ac));
    } catch {
      // A missing sound must never stop a game
    }
  },
};

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'keydown', 'touchend']) {
    window.addEventListener(type, () => audio.unlock(), { capture: true, passive: true });
  }
}
