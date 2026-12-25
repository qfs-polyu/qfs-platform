/**
 * The sounds of the intro and the hub, synthesised live with Web Audio: no
 * audio files and no library. Silent until the learner turns the sound on
 * (the preference is remembered), and silent whenever the operating system
 * asks for less motion.
 */
type Bus = {ac: AudioContext; bus: GainNode};

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const PLUCK = [392, 440, 493.88, 523.25, 587.33, 659.25];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class Sound {
  private core: Bus | null = null;
  private enabled = false;
  private lastAt = -1e9;
  private listeners = new Set<(on: boolean) => void>();

  constructor() {
    try {
      this.enabled = window.localStorage.getItem('qfs_sfx') === 'on';
    } catch {
      // storage unavailable: stay silent
    }
  }

  subscribe(listener: (on: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get on(): boolean {
    return this.enabled;
  }

  /** When the last dedicated sound played, so a generic click does not double up. */
  get last(): number {
    return this.lastAt;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) this.open();
    try {
      window.localStorage.setItem('qfs_sfx', this.enabled ? 'on' : 'off');
    } catch {
      // storage unavailable
    }
    this.listeners.forEach((listener) => listener(this.enabled));
    return this.enabled;
  }

  /** The audio context is created on the first gesture, never before. */
  private open(): Bus | null {
    const AudioCtor = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    const activation = navigator.userActivation;
    if (!AudioCtor || (activation && !activation.hasBeenActive)) return null;
    if (!this.core) {
      const ac = new AudioCtor();
      const bus = ac.createGain();
      bus.gain.value = 0.08;
      bus.connect(ac.destination);
      this.core = {ac, bus};
    }
    if (this.core.ac.state === 'suspended') void this.core.ac.resume();
    return this.core;
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0): void {
    if (!this.enabled || reduced()) return;
    const core = this.open();
    if (!core) return;
    this.lastAt = performance.now();
    const t = core.ac.currentTime + delay;
    const o = core.ac.createOscillator();
    const g = core.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(core.bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  private noise(dur: number, freq: number, vol: number): void {
    if (!this.enabled || reduced()) return;
    const core = this.open();
    if (!core) return;
    this.lastAt = performance.now();
    const n = Math.max(8, Math.round(core.ac.sampleRate * dur));
    const buf = core.ac.createBuffer(1, n, core.ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = core.ac.createBufferSource();
    const f = core.ac.createBiquadFilter();
    const g = core.ac.createGain();
    src.buffer = buf;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.4;
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(core.bus);
    src.start();
  }

  /** A soft tap on paper: the fallback for any clickable control. */
  tap(): void {
    this.tone('triangle', 380, 190, 0.035, 0.5);
  }

  /** The lantern's mechanical switch: rising when the light comes on, falling when it goes off. */
  switchClick(isOn: boolean): void {
    if (isOn) {
      this.tone('triangle', 520, 780, 0.045, 0.5);
      this.tone('triangle', 780, 1040, 0.045, 0.36, 0.05);
    } else {
      this.tone('triangle', 440, 300, 0.045, 0.5);
      this.tone('triangle', 300, 210, 0.045, 0.36, 0.05);
    }
    this.noise(0.012, 3200, 0.3);
  }

  /** A dull knock of rock. */
  thud(): void {
    this.tone('sine', 140, 72, 0.11, 0.9);
    this.noise(0.03, 260, 0.22);
  }

  /** One note of the six-level marimba. */
  pluck(i: number): void {
    const f = PLUCK[Math.max(0, Math.min(5, i | 0))];
    this.tone('triangle', f * 1.012, f, 0.24, 0.55);
    this.tone('sine', f * 2, f * 2, 0.12, 0.12);
  }

  /** The water-colour transition between scenes. */
  ripple(): void {
    this.tone('sine', 260, 150, 0.22, 0.9);
  }

  /** A pentatonic chime, one pitch per ore. */
  crystal(i: number): void {
    const f = PENTA[i % 6];
    this.tone('sine', f, f, 0.5, 0.7);
    this.tone('sine', f * 2, f * 2, 0.32, 0.22);
  }

  /** The tick of the fee slider. */
  tick(): void {
    this.noise(0.008, 2600, 0.5);
  }

  /** The wax seal pressed into paper. */
  stamp(): void {
    this.tone('sine', 150, 58, 0.13, 0.9);
    this.noise(0.05, 900, 0.5);
  }

  /** The decision coin landing. */
  coin(): void {
    this.tone('sine', 1318.5, 1318.5, 0.28, 0.5);
    this.tone('sine', 1760, 1760, 0.42, 0.4, 0.06);
  }
}

let sound: Sound | null = null;

/** The one synthesiser shared by the intro and the hub. */
export function sfx(): Sound {
  if (!sound) sound = new Sound();
  return sound;
}
