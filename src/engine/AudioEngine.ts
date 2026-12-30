import type { SoundProfile } from '../config/settings';

interface Voice {
  /** Filtered noise burst: the click of the key. */
  noise?: { type: BiquadFilterType; frequency: number; q: number; decay: number; gain: number };
  /** Pitched body under the click. */
  tone?: { type: OscillatorType; from: number; to: number; decay: number; gain: number };
  /** Seconds to fade in. Softens the start of a note. */
  attack?: number;
  /** Seconds after the keystroke. */
  delay?: number;
}

const VOICES: Record<SoundProfile, Voice[]> = {
  blue: [
    { noise: { type: 'highpass', frequency: 3800, q: 0.8, decay: 0.018, gain: 0.55 } },
    { noise: { type: 'bandpass', frequency: 1700, q: 1.6, decay: 0.045, gain: 0.5 } },
  ],
  creamy: [
    { noise: { type: 'lowpass', frequency: 950, q: 1.2, decay: 0.055, gain: 0.9 } },
    { tone: { type: 'sine', from: 210, to: 120, decay: 0.06, gain: 0.35 } },
  ],
  soft: [{ noise: { type: 'lowpass', frequency: 520, q: 0.6, decay: 0.04, gain: 0.7 } }],
  typewriter: [
    { noise: { type: 'bandpass', frequency: 2600, q: 2.2, decay: 0.03, gain: 1 } },
    { tone: { type: 'square', from: 170, to: 70, decay: 0.05, gain: 0.16 } },
  ],
  futuristic: [{ tone: { type: 'triangle', from: 1150, to: 480, decay: 0.07, gain: 0.3 } }],
  chime: [
    { tone: { type: 'sine', from: 1046, to: 1046, decay: 0.28, gain: 0.16 } },
    { tone: { type: 'sine', from: 2093, to: 2093, decay: 0.18, gain: 0.07 } },
  ],
  thock: [
    { noise: { type: 'lowpass', frequency: 620, q: 2.5, decay: 0.05, gain: 0.8 } },
    { tone: { type: 'sine', from: 150, to: 78, decay: 0.09, gain: 0.6 } },
  ],
  tack: [
    { noise: { type: 'bandpass', frequency: 3200, q: 3, decay: 0.014, gain: 1 } },
    { tone: { type: 'triangle', from: 820, to: 540, decay: 0.022, gain: 0.3 } },
    { noise: { type: 'bandpass', frequency: 2300, q: 3, decay: 0.012, gain: 0.5 }, delay: 0.032 },
  ],
  rain: [
    { tone: { type: 'sine', from: 1250, to: 1900, decay: 0.045, gain: 0.2 }, attack: 0.004 },
    { tone: { type: 'sine', from: 900, to: 1350, decay: 0.06, gain: 0.09 }, attack: 0.004, delay: 0.05 },
    { noise: { type: 'bandpass', frequency: 4200, q: 0.7, decay: 0.05, gain: 0.08 }, attack: 0.006 },
  ],
  piano: [
    { tone: { type: 'sine', from: 261.6, to: 261.6, decay: 0.6, gain: 0.26 }, attack: 0.008 },
    { tone: { type: 'sine', from: 523.3, to: 523.3, decay: 0.35, gain: 0.09 }, attack: 0.008 },
    { tone: { type: 'sine', from: 784.9, to: 784.9, decay: 0.2, gain: 0.03 }, attack: 0.008 },
    { noise: { type: 'lowpass', frequency: 400, q: 0.5, decay: 0.03, gain: 0.25 } },
  ],
  marimba: [
    { tone: { type: 'sine', from: 392, to: 392, decay: 0.26, gain: 0.32 }, attack: 0.002 },
    { tone: { type: 'sine', from: 1568, to: 1568, decay: 0.07, gain: 0.1 } },
  ],
  musicbox: [
    { tone: { type: 'sine', from: 1568, to: 1568, decay: 0.45, gain: 0.12 } },
    { tone: { type: 'sine', from: 4704, to: 4704, decay: 0.09, gain: 0.035 } },
  ],
  paper: [
    { noise: { type: 'bandpass', frequency: 2400, q: 0.5, decay: 0.07, gain: 0.32 }, attack: 0.012 },
    { noise: { type: 'lowpass', frequency: 420, q: 0.6, decay: 0.03, gain: 0.35 } },
  ],
  bubbles: [
    { tone: { type: 'sine', from: 380, to: 1080, decay: 0.075, gain: 0.42 }, attack: 0.005 },
    { tone: { type: 'sine', from: 720, to: 1500, decay: 0.04, gain: 0.12 }, attack: 0.004, delay: 0.045 },
  ],
  wood: [
    { tone: { type: 'sine', from: 880, to: 800, decay: 0.05, gain: 0.42 } },
    { tone: { type: 'triangle', from: 1480, to: 1390, decay: 0.025, gain: 0.18 } },
  ],
  glass: [
    { tone: { type: 'sine', from: 1760, to: 1760, decay: 0.22, gain: 0.13 } },
    { tone: { type: 'sine', from: 4858, to: 4858, decay: 0.1, gain: 0.05 } },
    { noise: { type: 'highpass', frequency: 6000, q: 0.7, decay: 0.008, gain: 0.2 } },
  ],
  arcade: [
    { tone: { type: 'square', from: 523.3, to: 523.3, decay: 0.03, gain: 0.1 } },
    { tone: { type: 'square', from: 1046.5, to: 1046.5, decay: 0.06, gain: 0.1 }, delay: 0.03 },
  ],
};

const PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];

/** These play notes of one scale, so that fast typing stays in tune. */
const MELODIC = new Set<SoundProfile>(['chime', 'piano', 'marimba', 'musicbox', 'glass', 'arcade']);
/** How far the pitch may wander either way. Real keys never sound identical twice. */
const DRIFT: Partial<Record<SoundProfile, number>> = { bubbles: 0.28, rain: 0.3, wood: 0.12 };

/** Evens out loudness between sounds; anything not listed plays at 1. */
const LEVEL: Partial<Record<SoundProfile, number>> = {
  soft: 3.5, rain: 2.2, paper: 2.6, tack: 1.8, arcade: 2, musicbox: 1.6, glass: 1.4, blue: 1.1, typewriter: 1.4, futuristic: 1.4,
};
/** Lifts single keystrokes to a comfortable level; the limiter catches what fast typing stacks on top. */
const LOUDNESS = 3;
/** A keystroke held back longer than this by the browser is dropped rather than played late. */
const MAX_LATE_MS = 250;

/** Every sound is synthesised, so there are no audio files to load or license. */
export class AudioEngine {
  private readonly limiter: DynamicsCompressorNode;
  private output: GainNode;
  /** Numbers each request, so one still waiting for the browser gives way to anything newer. */
  private latest = 0;
  private readonly noise: AudioBuffer;

  constructor(private readonly context: AudioContext) {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.08;
    limiter.connect(context.destination);
    this.limiter = limiter;
    this.output = context.createGain();
    this.output.connect(limiter);
    this.noise = this.context.createBuffer(1, this.context.sampleRate * 0.1, this.context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  set volume(percent: number) {
    this.output.gain.value = (percent / 100) ** 2 * LOUDNESS;
  }

  /** Cuts off everything sounding, scheduled or waiting. Nothing of it can be heard later. */
  silence(): void {
    this.latest++;
    const level = this.output.gain.value;
    this.output.disconnect();
    this.output = this.context.createGain();
    this.output.gain.value = level;
    this.output.connect(this.limiter);
  }

  key(profile: SoundProfile): void {
    const drift = DRIFT[profile] ?? 0.06;
    const pitch = MELODIC.has(profile)
      ? PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)]
      : 1 - drift + Math.random() * drift * 2;
    this.play(VOICES[profile], pitch, LEVEL[profile]);
  }

  error(): void {
    this.play([{ tone: { type: 'triangle', from: 190, to: 110, decay: 0.12, gain: 0.3 } }], 1);
  }

  private play(voices: Voice[], pitch: number, level = 1): void {
    const start = () => voices.forEach((voice) => this.voice(voice, pitch, level));
    if (this.context.state === 'running') {
      this.latest++;
      return start();
    }
    const asked = performance.now();
    const request = ++this.latest;
    this.context.resume().then(() => request === this.latest && performance.now() - asked < MAX_LATE_MS && start(), () => undefined);
  }

  private voice({ noise, tone, attack = 0, delay = 0 }: Voice, pitch: number, level: number): void {
    const now = this.context.currentTime + delay;
    if (noise) {
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      source.buffer = this.noise;
      filter.type = noise.type;
      filter.frequency.value = noise.frequency * pitch;
      filter.Q.value = noise.q;
      source.connect(filter).connect(this.envelope(now, noise.gain * level, noise.decay, attack));
      source.start(now);
      source.stop(now + noise.decay);
    }
    if (tone) {
      const oscillator = this.context.createOscillator();
      oscillator.type = tone.type;
      oscillator.frequency.setValueAtTime(tone.from * pitch, now);
      oscillator.frequency.exponentialRampToValueAtTime(tone.to * pitch, now + tone.decay);
      oscillator.connect(this.envelope(now, tone.gain * level, tone.decay, attack));
      oscillator.start(now);
      oscillator.stop(now + tone.decay);
    }
  }

  private envelope(at: number, gain: number, decay: number, attack: number): GainNode {
    const node = this.context.createGain();
    if (attack) {
      node.gain.setValueAtTime(0.0001, at);
      node.gain.exponentialRampToValueAtTime(gain, at + attack);
    } else node.gain.setValueAtTime(gain, at);
    node.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    node.connect(this.output);
    return node;
  }
}
