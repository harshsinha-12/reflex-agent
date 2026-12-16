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
  const t1 = t0 + Math.max(attack, 0.003);
  const t2 = Math.max(t1 + 0.012, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t1);
  g.gain.exponentialRampToValueAtTime(0.0001, t2);
  g.connect(live.master);
  return { ctx: live.ctx, g, t0, t2 };
}

function tone(freq: number, peak: number, dur: number, opts: { end?: number; type?: OscillatorType; delay?: number; attack?: number } = {}) {
  const shape = shaped(peak, opts.attack ?? 0.005, dur, opts.delay ?? 0);
  if (!shape) return;
  const osc = shape.ctx.createOscillator();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(Math.max(40, freq), shape.t0);
  if (opts.end) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.end), shape.t2);
  osc.connect(shape.g);
  osc.start(shape.t0);
  osc.stop(shape.t2 + 0.02);
}

function noise(freq: number, peak: number, dur: number, opts: { end?: number; type?: BiquadFilterType; q?: number; delay?: number; attack?: number } = {}) {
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

/* One body pitch per key, left to right, so the two E keys are not the same tap. */
const KEY = [158, 176, 198, 222, 186, 248];

export function playKey(index: number, hit = false) {
  const freq = KEY[index] ?? 190;
  noise(2400, 0.2, 0.016, { type: 'highpass', q: 0.6 });
  tone(freq, 0.11, 0.07, { end: freq * 0.62 });
  if (hit) tone(880, 0.045, 0.14, { delay: 0.04, attack: 0.01 });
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
  for (let i = 0; i < slats; i++) noise(420 + i * 90, closed ? 0.075 : 0.042, 0.035, { delay: quick ? 0 : i * 0.03, q: 3.2 });
  if (closed && !quick) tone(118, 0.04, 0.1, { delay: 0.22 });
}

export function playChain() {
  for (let i = 0; i < 4; i++) noise(1700 + i * 380, 0.1 - i * 0.015, 0.018, { delay: i * 0.035, type: 'highpass', q: 0.7 });
}

/* The click of the switch. The chain is separate, because the hop lands later. */
export function playLamp(on: boolean) {
  noise(3400, 0.2, 0.014, { type: 'highpass', q: 0.7 });
  tone(on ? 186 : 132, 0.1, 0.08, { end: on ? 140 : 88 });
  if (on) tone(392, 0.03, 0.22, { attack: 0.03, delay: 0.02 });
}
