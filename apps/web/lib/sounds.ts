/* Physical clicks for the objects on the page. Synthesized here, so nothing is fetched or stored. */
import { reducedMotion } from './motion';

let audio: AudioContext | null = null;
let master: GainNode | null = null;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

function bus(): { ctx: AudioContext; master: GainNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!audio) {
      audio = new Ctor();
      master = audio.createGain();
      master.gain.value = 0.85;
      master.connect(audio.destination);
    }
  } catch {
    return null;
  }
  if (audio.state === 'suspended') void audio.resume().catch(() => {});
  return { ctx: audio, master: master! };
}

function shaped(peak: number, attack: number, dur: number, delay: number) {
  const live = bus();
  if (!live) return null;
  const g = live.ctx.createGain();
  const t0 = live.ctx.currentTime + delay;
  const t1 = t0 + Math.max(attack, 0.001);
  const t2 = Math.max(t1 + 0.004, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t1);
  g.gain.exponentialRampToValueAtTime(0.0001, t2);
  g.connect(live.master);
  return { ctx: live.ctx, g, t0, t2 };
}

function tone(
  freq: number,
  peak: number,
  dur: number,
  opts: {
    end?: number;
    type?: OscillatorType;
    delay?: number;
    attack?: number;
    lowpass?: number;
  } = {},
) {
  const shape = shaped(peak, opts.attack ?? 0.005, dur, opts.delay ?? 0);
  if (!shape) return;
  const osc = shape.ctx.createOscillator();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(Math.max(40, freq), shape.t0);
  if (opts.end) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.end), shape.t2);
  if (opts.lowpass) {
    const filter = shape.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.lowpass, shape.t0);
    osc.connect(filter);
    filter.connect(shape.g);
  } else {
    osc.connect(shape.g);
  }
  osc.start(shape.t0);
  osc.stop(shape.t2 + 0.02);
}

function noise(
  freq: number,
  peak: number,
  dur: number,
  opts: { end?: number; type?: BiquadFilterType; q?: number; delay?: number; attack?: number } = {},
) {
  const shape = shaped(peak, opts.attack ?? 0.003, dur, opts.delay ?? 0);
  if (!shape) return;
  const { ctx } = shape;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type ?? 'bandpass';
  filter.Q.value = opts.q ?? 0.8;
  filter.frequency.setValueAtTime(Math.max(40, freq), shape.t0);
  if (opts.end) filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.end), shape.t2);
  src.connect(filter);
  filter.connect(shape.g);
  src.start(shape.t0);
  src.stop(shape.t2 + 0.02);
}

/* Bottom-out pitch rises left to right, the way a row of switches does. The two E keys differ because they sit in different places. */
const KEY = [112, 122, 132, 144, 156, 170];

/* Tactile switch: the leaf ticks, the cap bottoms out a few milliseconds later, then the stem returns. */
export function playKey(index: number, hit = false) {
  const body = KEY[index] ?? 136;
  const leaf = 1700 + index * 80;
  tone(leaf, 0.08, 0.007, { type: 'square', attack: 0.001, lowpass: 4800 });
  tone(leaf * 0.5, 0.05, 0.01, { type: 'triangle', attack: 0.001, delay: 0.001, lowpass: 2200 });
  tone(body, 0.4, 0.06, { end: body * 0.48, type: 'sine', attack: 0.001, delay: 0.011 });
  tone(body * 2, 0.14, 0.04, {
    end: body * 0.9,
    type: 'triangle',
    attack: 0.001,
    delay: 0.012,
    lowpass: 800,
  });
  noise(body * 3, 0.045, 0.03, { type: 'lowpass', q: 0.5, delay: 0.011, attack: 0.001 });
  tone(leaf * 0.84, 0.08, 0.008, { type: 'square', attack: 0.001, delay: 0.08, lowpass: 4200 });
  tone(leaf * 1.7, 0.03, 0.006, { attack: 0.001, delay: 0.081 });
  if (hit) tone(body * 6.2, 0.045, 0.09, { delay: 0.024, attack: 0.005 });
}

export function playListen() {
  noise(700, 0.05, 0.14, { end: 1800, q: 0.6, attack: 0.02 });
  tone(494, 0.04, 0.16, { end: 622, attack: 0.02 });
}

export function playSend() {
  tone(740, 0.05, 0.12, { end: 494 });
  noise(1100, 0.03, 0.05, { q: 0.7 });
}

export function playMiss() {
  tone(210, 0.04, 0.1, { end: 130 });
  noise(500, 0.03, 0.04, { q: 0.8 });
}

/* Press is the halt. Release is the key coming back up. */
export function playStop(release = false) {
  if (release) {
    noise(3000, 0.12, 0.01, { type: 'highpass', q: 0.5 });
    tone(280, 0.06, 0.05, { end: 190 });
    return;
  }
  noise(2000, 0.22, 0.012, { type: 'highpass', q: 0.5 });
  tone(200, 0.14, 0.09, { end: 90, type: 'triangle' });
  tone(96, 0.06, 0.16, { end: 58, delay: 0.02 });
}

export function playEnvelope(open: boolean) {
  if (reducedMotion()) {
    noise(open ? 1600 : 700, 0.07, 0.08, { q: 0.6 });
    if (open) tone(523, 0.04, 0.14, { delay: 0.04, attack: 0.01 });
    return;
  }
  if (open) {
    noise(700, 0.06, 0.16, { end: 2200, q: 0.45 });
    noise(2000, 0.045, 0.12, { end: 900, delay: 0.24, q: 0.5 });
    tone(523, 0.04, 0.18, { delay: 0.4, attack: 0.012 });
    tone(784, 0.028, 0.2, { delay: 0.43, attack: 0.012 });
    return;
  }
  noise(1600, 0.055, 0.15, { end: 500, q: 0.5 });
  tone(160, 0.05, 0.1, { end: 90, delay: 0.06 });
}

export function playBlinds(closed: boolean) {
  const quick = reducedMotion();
  tone(closed ? 260 : 340, 0.06, 0.08, { end: closed ? 150 : 230, type: 'triangle' });
  const slats = quick ? 1 : 6;
  for (let i = 0; i < slats; i++)
    noise(420 + i * 90, closed ? 0.075 : 0.042, 0.035, { delay: quick ? 0 : i * 0.03, q: 3.2 });
  if (closed && !quick) tone(118, 0.04, 0.1, { delay: 0.22 });
}

/* Brass beads, speeding up as the chain goes taut. Each one rings a little off from a pure note. */
const BEAD = [2140, 1680, 2480, 1420, 1960];
const BEAD_AT = [0, 0.048, 0.084, 0.11, 0.128];

export function playChain() {
  BEAD.forEach((freq, i) => {
    const delay = BEAD_AT[i];
    const peak = i === BEAD.length - 1 ? 0.16 : 0.1;
    tone(freq, peak, 0.042, { end: freq * 0.74, delay, attack: 0.001 });
    tone(freq * 2.41, peak * 0.42, 0.028, { delay, attack: 0.001 });
    tone(freq * 3.8, peak * 0.18, 0.018, { delay: delay + 0.001, attack: 0.001 });
    noise(freq, peak * 0.35, 0.012, { type: 'bandpass', q: 1.6, delay, attack: 0.001 });
  });
}

/* The switch snaps when the hop lands. A knock, not a note. On adds a little bulb warmth; off lets one bead settle. */
export function playLamp(on: boolean) {
  tone(1780, 0.04, 0.02, { attack: 0.001 });
  tone(2710, 0.018, 0.014, { attack: 0.001 });
  tone(on ? 2400 : 1900, 0.11, 0.006, {
    type: 'square',
    attack: 0.001,
    delay: 0.01,
    lowpass: 5000,
  });
  noise(on ? 1400 : 900, 0.18, 0.022, { q: 1.3, attack: 0.001, delay: 0.012 });
  tone(on ? 210 : 148, 0.3, 0.04, {
    end: on ? 150 : 108,
    type: 'sine',
    attack: 0.001,
    delay: 0.012,
  });
  if (on) noise(420, 0.06, 0.2, { end: 200, type: 'lowpass', q: 0.6, attack: 0.04, delay: 0.03 });
  else tone(1480, 0.028, 0.018, { attack: 0.001, delay: 0.055 });
}
