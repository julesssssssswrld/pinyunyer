import { trace } from './trace.js';

// Auld Lang Syne (traditional), as [MIDI note, beats]
export const TUNE = [
  [60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1],
  [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3], [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1],
  [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3], [74, 1],
  [72, 1.5], [69, 0.5], [69, 1], [65, 1], [67, 1.5], [65, 0.5], [67, 1], [74, 1],
  [72, 1.5], [69, 0.5], [69, 1], [72, 1], [74, 3], [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1],
  [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3],
];

const BEAT = 60 / 84;
const defaultContext = () => new (window.AudioContext || window.webkitAudioContext)();

export class Sound {
  on = false;
  context = null;

  constructor(createContext = defaultContext) {
    this.createContext = createContext;
  }

  get ready() {
    return this.context !== null;
  }

  // must run inside a tap, or phones keep the page silent
  unlock() {
    try {
      if (!this.context) {
        const context = this.createContext();
        const limiter = context.createDynamicsCompressor();
        limiter.connect(context.destination);
        this.master = context.createGain();
        this.master.connect(limiter);
        this.music = context.createGain();
        this.music.gain.value = 0.5;
        this.music.connect(this.master);
        this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.context = context;
        this.index = 0;
        this.next = 0;
        this.on = true;
      }
      this.context.resume();
    } catch {
      this.context = null;
      this.on = false;
    }
  }

  toggle() {
    if (!this.context) return this.unlock();
    this.on = !this.on;
    this.master.gain.value = this.on ? 1 : 0;
    if (this.on) this.context.resume();
  }

  get playing() {
    return this.on && this.context?.state === 'running';
  }

  tick(isNewYear) {
    if (!isNewYear || !this.playing) return;
    const now = this.context.currentTime;
    if (this.next < now) this.next = now + 0.1;
    while (this.next < now + 0.4) {
      const [note, beats] = TUNE[this.index];
      this.note(note, this.next);
      this.next += beats * BEAT;
      this.index = (this.index + 1) % TUNE.length;
    }
  }

  // a music box tone: a soft fundamental and a faint higher partial
  note(midi, time) {
    const frequency = 440 * 2 ** ((midi + 12 - 69) / 12); trace.hit('note', true); //> note
    for (const [ratio, level, length] of [[1, 0.16, 1.8], [3, 0.025, 0.7], [0.5, 0.05, 1.8]]) {
      const oscillator = this.context.createOscillator();
      oscillator.frequency.value = frequency * ratio;
      const gain = this.envelope(this.music, time, level, 0.008, length);
      oscillator.connect(gain);
      oscillator.start(time);
      oscillator.stop(time + length);
    }
  }

  envelope(out, time, peak, attack, length) {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    gain.connect(out);
    return gain;
  }

  hiss(type, from, to, delay, peak, attack, length) {
    const time = this.context.currentTime + delay;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(to, time + length);
    source.connect(filter);
    filter.connect(this.envelope(this.master, time, peak, attack, length));
    source.start(time, Math.random() * 0.4);
    source.stop(time + length);
  }

  launch() {
    if (!this.playing) return;
    this.hiss('bandpass', 500, 2600, 0, 0.05, 0.25, 0.5);
  }

  burst() {
    if (!this.playing) return;
    this.hiss('lowpass', 900, 90, 0, 0.35, 0.01, 0.6);
    for (let i = 0; i < 6; i++) this.hiss('highpass', 3000, 3000, 0.1 + Math.random() * 0.6, 0.05, 0.002, 0.04);
  }
}
