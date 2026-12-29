/**
 * Procedural Web Audio SFX for APEX SHOWDOWN Phase 2:
 * Punchy rifle cracks, concrete chips, wall shatter crunches, deep explosions, and reload clicks.
 */
export class ArenaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.ready = false;
  }

  unlock() {
    if (this.ready) {
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.65;
    this.master.connect(this.ctx.destination);

    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.ready = true;
  }

  playShot() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;

    // Punchy low-end body
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195 + Math.random() * 20, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.08);
    og.gain.setValueAtTime(0.28, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(og); og.connect(this.master);
    osc.start(t); osc.stop(t + 0.1);

    // Crisp supersonic noise crack
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1850 + Math.random() * 350, t);
    filt.Q.value = 0.85;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.26, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    ns.connect(filt); filt.connect(ng); ng.connect(this.master);
    ns.start(t); ns.stop(t + 0.08);
  }

  playImpact(material = 'stone') {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = material === 'wood' ? 620 : 1200 + Math.random() * 400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    ns.connect(filt); filt.connect(g); g.connect(this.master);
    ns.start(t); ns.stop(t + 0.065);
  }

  playShatter(material = 'stone') {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(material === 'wood' ? 1100 : 1750, t);
    filt.frequency.exponentialRampToValueAtTime(220, t + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    ns.connect(filt); filt.connect(g); g.connect(this.master);
    ns.start(t); ns.stop(t + 0.4);
  }

  playExplosion() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;

    // Sub boom
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.55);
    og.gain.setValueAtTime(0.65, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(og); og.connect(this.master);
    osc.start(t); osc.stop(t + 0.62);

    // Massive concrete blast roar
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2400, t);
    filt.frequency.exponentialRampToValueAtTime(160, t + 0.78);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.58, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    ns.connect(filt); filt.connect(ng); ng.connect(this.master);
    ns.start(t); ns.stop(t + 0.88);
  }

  playReload() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, t);
    osc.frequency.setValueAtTime(980, t + 0.08);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.16);
  }

  playHitmarker() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(820, t + 0.04);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.05);
  }

  playHeadshot() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, t);
    osc.frequency.exponentialRampToValueAtTime(1650, t + 0.09);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.12);
  }

  playElim() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    // Sparkling golden coin-cascade chime!
    [987.77, 1318.5, 1567.98, 2093.0, 2637.0].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const st = t + idx * 0.038;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.14, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g); g.connect(this.master);
      osc.start(st); osc.stop(st + 0.3);
    });
  }

  playDash() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1800, t);
    filt.frequency.exponentialRampToValueAtTime(360, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    ns.connect(filt); filt.connect(g); g.connect(this.master);
    ns.start(t); ns.stop(t + 0.22);
  }

  playHeal() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const st = t + i * 0.055;
      g.gain.setValueAtTime(0.09, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.32);
      osc.connect(g); g.connect(this.master);
      osc.start(st); osc.stop(st + 0.34);
    });
  }

  playJumpPad(amp = 1.0) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.22);
    g.gain.setValueAtTime(0.24 * amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.28);
  }

  playGasHiss() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    ns.connect(filt); filt.connect(g); g.connect(this.master);
    ns.start(t); ns.stop(t + 0.58);
  }

  playCrowdCheer() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(780, t);
    filt.frequency.linearRampToValueAtTime(1180, t + 0.5);
    filt.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    ns.connect(filt); filt.connect(g); g.connect(this.master);
    ns.start(t); ns.stop(t + 1.45);
  }

  playVaultOpen() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const st = t + i * 0.08;
      g.gain.setValueAtTime(0.16, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.35);
      osc.connect(g); g.connect(this.master);
      osc.start(st); osc.stop(st + 0.38);
    });
  }

  playCashoutSteal() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.setValueAtTime(480, t + 0.15);
    osc.frequency.setValueAtTime(740, t + 0.3);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.58);
  }

  playVictory() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 4 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const st = t + i * 0.11;
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.9);
      osc.connect(g); g.connect(this.master);
      osc.start(st); osc.stop(st + 0.95);
    });
  }
}
