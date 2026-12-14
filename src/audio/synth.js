export class Synth {
  constructor(muted) {
    this.muted = muted;
  }
  wake() {
    if (this.muted || !window.AudioContext) return;
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      this.bus = c.createGain();
      this.bus.gain.value = 0.38;
      this.bus.connect(c.destination);
      const buf = (this.crack = c.createBuffer(1, Math.floor(c.sampleRate * 0.07), c.sampleRate));
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 5;
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.muted = !this.muted;
    if (this.bus) this.bus.gain.setTargetAtTime(this.muted ? 0 : 0.38, this.ctx.currentTime, 0.005);
    if (!this.muted) {
      this.wake();
      this.select(1);
    }
    return this.muted;
  }
  tone(hz, duration, vol, delay = 0, end = hz, type = 'sine') {
    const c = this.ctx;
    if (!c || this.muted) return;
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration * 0.64);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + duration + 0.01);
  }
  crisp(delay = 0) {
    if (!this.ctx || this.muted) return;
    const n = this.ctx.createBufferSource(),
      g = this.ctx.createGain();
    n.buffer = this.crack;
    g.gain.value = 0.23;
    n.connect(g).connect(this.bus);
    n.start(this.ctx.currentTime + delay);
  }
  select(n, back = false) {
    const hz = [523.25, 587.33, 659.25, 783.99, 880][(n - 1) % 5] * 2 ** Math.min(3, Math.floor((n - 1) / 5));
    this.tone(hz, 0.24, 0.32, 0, back ? hz * 0.78 : hz);
    this.tone(hz * 2.01, 0.09, 0.09);
  }
  chord(delay) {
    [523, 659, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.8, 0.16, delay + i * 0.036));
    this.tone(1568, 0.7, 0.12, delay);
    this.tone(3160, 0.42, 0.04, delay);
  }
  play(m, warning) {
    if (m.partner) {
      for (let i = 0; i < 3; i++) {
        this.tone(410 + i * 66, 0.17, 0.48, i * 0.117, 115, 'triangle');
        this.crisp(i * 0.117 + 0.036);
      }
    } else {
      this.crisp();
      this.tone(1760, 0.24, 0.19);
      this.tone(560, 0.16, 0.42, 0.02, 250);
      for (let w = 1; w <= m.W; w++) {
        const t = 0.095 + (w - 1) * 0.11,
          f = 440 * 2 ** (w / 5);
        this.tone(220, 0.2, 0.31, t, 410);
        this.tone(f, 0.42, 0.26, t);
        this.tone(f * 1.5, 0.35, 0.14, t + 0.02);
        if (m.events.some((e) => e.wave === w && e.gold))
          for (let i = 0; i < 5; i++)
            this.tone(f * 2 ** (i / 4), 0.35, 0.11, t + 0.023 * i, f * 2 ** ((i + 1) / 4));
      }
    }
    if (m.saved || m.R >= 2) this.chord(m.partner ? 0.3 : m.W * 0.11);
    if (warning && !m.saved) for (const t of [0.22, 0.4]) this.tone(120, 0.23, 0.26, t, 80);
  }
}
