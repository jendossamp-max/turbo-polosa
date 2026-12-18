window.TurboSoftAudioEngine = class {
  constructor(save, state, onMuteChange) {
    this.save = save || {};
    this.state = state || null;
    this.onMuteChange = typeof onMuteChange === 'function' ? onMuteChange : null;
    this.muted = Boolean(this.save && this.save.muted);

    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.filterNode = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.isRunning = false;
    this.stepTimer = null;
    this.stepIndex = 0;
    this.currentMapId = null;

    // 16th-note grid (4 steps = 1 beat, 16 steps = 1 bar)
    this.trackConfigs = {
      winter: {
        tempoMs: 112, // ~134 BPM Phonk/Drift
        filterFreq: 2100,
        scale: [130.81, 155.56, 174.61, 196.0, 233.08], // C minor
        bassPattern: [0, 0, -1, -1, 0, 0, 3, -1, 2, 2, -1, -1, 4, 3, 2, 1],
        leadPattern: [523.25, 0, 622.25, 0, 698.46, 0, 783.99, 622.25, 523.25, 0, 932.33, 0, 783.99, 698.46, 622.25, 0],
        kickSteps: [0, 4, 7, 8, 12],
        snareSteps: [4, 12],
        hatEvery: 2
      },
      highway: {
        tempoMs: 108, // ~139 BPM Eurobeat/Hard-house
        filterFreq: 2500,
        scale: [146.83, 164.81, 196.0, 220.0, 246.94],
        bassPattern: [0, 2, 0, 2, 0, 2, 3, 2, 1, 3, 1, 3, 4, 3, 2, 1],
        leadPattern: [587.33, 0, 587.33, 783.99, 0, 880.0, 783.99, 659.25, 587.33, 0, 880.0, 0, 987.77, 880.0, 783.99, 659.25],
        kickSteps: [0, 4, 8, 12],
        snareSteps: [4, 12],
        hatEvery: 2
      },
      canyon: {
        tempoMs: 110, // ~136 BPM Desert Bass/Breakbeat
        filterFreq: 2250,
        scale: [110.0, 130.81, 146.83, 164.81, 196.0],
        bassPattern: [0, 0, 3, 0, 0, 2, 4, 3, 0, 0, 3, 0, 2, 1, 2, 3],
        leadPattern: [440.0, 0, 587.33, 659.25, 0, 783.99, 659.25, 0, 440.0, 523.25, 659.25, 0, 880.0, 783.99, 659.25, 587.33],
        kickSteps: [0, 3, 6, 8, 11, 14],
        snareSteps: [4, 12],
        hatEvery: 2
      },
      coast: {
        tempoMs: 105, // ~142 BPM Club/Future Garage
        filterFreq: 2400,
        scale: [174.61, 196.0, 220.0, 261.63, 293.66],
        bassPattern: [0, 0, 3, 0, 2, 0, 4, 3, 0, 0, 3, 2, 1, 0, 2, 3],
        leadPattern: [698.46, 0, 880.0, 0, 1046.5, 880.0, 783.99, 0, 698.46, 0, 880.0, 1046.5, 1174.66, 1046.5, 880.0, 783.99],
        kickSteps: [0, 4, 8, 12],
        snareSteps: [4, 12],
        hatEvery: 2
      },
      neocity: {
        tempoMs: 102, // ~147 BPM Dark Synth/Midtempo Phonk
        filterFreq: 2900,
        scale: [123.47, 146.83, 164.81, 185.0, 220.0],
        bassPattern: [0, 0, 0, 3, 0, 0, 4, 3, 1, 1, 0, 4, 3, 2, 1, 0],
        leadPattern: [493.88, 0, 739.99, 0, 880.0, 0, 739.99, 659.25, 493.88, 0, 987.77, 0, 880.0, 739.99, 659.25, 739.99],
        kickSteps: [0, 4, 7, 8, 12, 15],
        snareSteps: [4, 12],
        hatEvery: 1
      }
    };

    this._unlockBound = () => this.unlock();
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this._unlockBound, { passive: true });
      window.addEventListener('keydown', this._unlockBound, { passive: true });
    }
  }

  unlock() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.filterNode = this.ctx.createBiquadFilter();
        this.filterNode.type = 'lowpass';
        this.filterNode.frequency.value = 2200;
        this.filterNode.Q.value = 2.2;

        this.musicGain.connect(this.filterNode);
        this.filterNode.connect(this.compressor);
        this.sfxGain.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.musicGain.gain.value = 0.42;
        this.sfxGain.gain.value = 0.50;

        // Shared noise buffer for snare/hi-hat/crash
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;

        this.applyMuteState();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.syncMusicState();
    } catch (_err) {}
  }

  applyMuteState() {
    if (!this.masterGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.95, now, 0.03);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.save) this.save.muted = this.muted;
    try {
      const raw = localStorage.getItem('turbo_polosa_save_v4');
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.muted = this.muted;
        localStorage.setItem('turbo_polosa_save_v4', JSON.stringify(parsed));
      }
    } catch (_err) {}
    this.applyMuteState();
    if (!this.muted) this.unlock();
    this.syncMusicState();
    if (this.onMuteChange) this.onMuteChange();
  }

  getTrackConfig() {
    const mapId = (this.save && this.save.selectedMap) || 'winter';
    return this.trackConfigs[mapId] || this.trackConfigs.winter;
  }

  syncMusicState() {
    const shouldPlay = !this.muted && !document.hidden;
    if (!shouldPlay) {
      this.stopMusicLoop();
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;

    const mapId = (this.save && this.save.selectedMap) || 'winter';
    const cfg = this.getTrackConfig();
    const isPlaying = this.state && this.state.phase === 'playing';
    const isTurbo = this.state && this.state.turboActive > 0;

    if (this.filterNode) {
      const targetFreq = isTurbo ? cfg.filterFreq * 1.65 : (isPlaying ? cfg.filterFreq * 1.15 : cfg.filterFreq * 0.65);
      this.filterNode.frequency.setTargetAtTime(Math.min(9000, targetFreq), this.ctx.currentTime, 0.12);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(isPlaying ? 0.46 : 0.28, this.ctx.currentTime, 0.12);
    }
    if (!this.isRunning || this.currentMapId !== mapId) {
      this.startMusicLoop(mapId, cfg);
    }
  }

  startMusicLoop(mapId, cfg) {
    this.stopMusicLoop();
    this.currentMapId = mapId;
    this.isRunning = true;

    const tick = () => {
      if (!this.isRunning || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.playMusicStep(cfg, this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 16;

      const isTurbo = this.state && this.state.turboActive > 0;
      const isPlaying = this.state && this.state.phase === 'playing';
      const mult = isTurbo ? 0.84 : (isPlaying ? 0.96 : 1.06);
      this.stepTimer = setTimeout(tick, Math.max(72, Math.round(cfg.tempoMs * mult)));
    };

    tick();
  }

  stopMusicLoop() {
    this.isRunning = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  makeDistortionCurve(amount = 45) {
    const k = amount;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  playKick(now, boost = 1) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155 * boost, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playSnare(now) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    noise.start(now);
    noise.stop(now + 0.15);

    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    bg.gain.setValueAtTime(0.22, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    body.connect(bg);
    bg.connect(this.musicGain);
    body.start(now);
    body.stop(now + 0.11);
  }

  playHat(now, open = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 6200 : 7800;

    const g = this.ctx.createGain();
    const dur = open ? 0.11 : 0.045;
    g.gain.setValueAtTime(open ? 0.11 : 0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  playBass(now, freq, isTurbo) {
    const osc = this.ctx.createOscillator();
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.makeDistortionCurve(isTurbo ? 85 : 50);

    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    // Sidechain-style ducking on kick beats
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(isTurbo ? 0.34 : 0.27, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(shaper);
    shaper.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playLead(now, freq, isTurbo) {
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.007, now); // detuned drive

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isTurbo ? 0.14 : 0.10, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(g);
    osc2.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.20);
    osc2.stop(now + 0.20);
  }

  playMusicStep(cfg, step) {
    const now = this.ctx.currentTime;
    const isTurbo = Boolean(this.state && this.state.turboActive > 0);

    if (cfg.kickSteps.includes(step)) {
      this.playKick(now, isTurbo ? 1.15 : 1.0);
    }
    if (cfg.snareSteps.includes(step)) {
      this.playSnare(now);
    }
    if (step % cfg.hatEvery === 0) {
      this.playHat(now, step % 8 === 6);
    }

    const bassIdx = cfg.bassPattern[step % cfg.bassPattern.length];
    if (bassIdx >= 0) {
      const freq = cfg.scale[bassIdx % cfg.scale.length] * 0.5;
      this.playBass(now, freq, isTurbo);
    }

    const leadFreq = cfg.leadPattern[step % cfg.leadPattern.length];
    if (leadFreq > 0) {
      this.playLead(now, leadFreq, isTurbo);
    }
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.18) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playLaneShift() {
    this.playTone(260, 440, 0.07, 'sawtooth', 0.11);
  }

  playCoin(combo = 1) {
    const pitchBoost = Math.min(1.5, 1 + (combo - 1) * 0.08);
    this.playTone(820 * pitchBoost, 1320 * pitchBoost, 0.11, 'triangle', 0.17);
  }

  playPowerup() {
    this.playTone(480, 760, 0.12, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(760, 1180, 0.16, 'triangle', 0.16), 65);
  }

  playNearMiss() {
    this.playTone(620, 1140, 0.14, 'sawtooth', 0.14);
  }

  playTurbo() {
    this.playTone(150, 920, 0.34, 'sawtooth', 0.19);
  }

  playShieldBreak() {
    this.playTone(480, 130, 0.22, 'sawtooth', 0.20);
  }

  playCrash() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    this.playTone(150, 32, 0.36, 'sawtooth', 0.28);
    if (!this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.24);
    noise.connect(g);
    g.connect(this.sfxGain);
    noise.start();
    noise.stop(this.ctx.currentTime + 0.25);
  }
};
