(() => {
  'use strict';

  const PACK = window.TURBO_TRACKS_PACK || { order: ['winter'], tracks: {} };
  const MAPS = PACK.tracks || {};

  class SoftAudioEngine {
    constructor(saveRef, stateRef, onMuteChange) {
      this.save = saveRef;
      this.state = stateRef;
      this.onMuteChange = onMuteChange;
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.muted = Boolean(saveRef.muted);
      this.musicTimer = null;
      this.activeMode = null;
      this.activeTrackId = null;
      this.stepIndex = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = 0.85;
          this.masterGain.connect(this.ctx.destination);

          this.musicGain = this.ctx.createGain();
          this.musicGain.gain.value = 0.18;
          this.musicGain.connect(this.masterGain);

          this.sfxGain = this.ctx.createGain();
          this.sfxGain.gain.value = 0.65;
          this.sfxGain.connect(this.masterGain);
        } catch (_err) {
          this.ctx = null;
          return null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(mute) {
      this.muted = Boolean(mute);
      this.save.muted = this.muted;
      if (typeof this.onMuteChange === 'function') this.onMuteChange();

      if (this.muted) {
        this.stopMusic();
        if (this.masterGain && this.ctx) {
          try {
            this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
          } catch (_err) {}
        }
      } else {
        const ctx = this.ensureContext();
        if (ctx && this.masterGain) {
          try {
            this.masterGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.05);
          } catch (_err) {}
        }
        this.syncMusicState();
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) {
        this.playTone(523.25, 0.14, 'sine', 0.07, 659.25);
      }
    }

    playTone(freq, duration, type = 'sine', gainPeak = 0.07, slideToFreq = null, delay = 0) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxGain) return;
      try {
        const startAt = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = type === 'sawtooth' ? 'triangle' : type;
        osc.frequency.setValueAtTime(Math.max(40, freq), startAt);
        if (slideToFreq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(45, slideToFreq), startAt + duration);
        }

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.03);
      } catch (_err) {}
    }

    getDesiredMusicMode() {
      if (document.hidden || this.muted) return null;
      if (this.state.phase === 'playing') return 'race';
      if (this.state.phase === 'menu' || Boolean(this.state.activeSubModal)) return 'menu';
      return null;
    }

    startMusic(mode, trackId) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      this.stopMusic();
      this.activeMode = mode;
      this.activeTrackId = trackId;
      this.stepIndex = 0;

      const fallbackId = PACK.order && PACK.order[0] ? PACK.order[0] : 'winter';
      const mapObj = MAPS[trackId] || MAPS[fallbackId] || {};
      const m = mapObj.music || {
        menuStepMs: 350,
        raceStepMs: 215,
        cutoff: 1000,
        driveGain: 0.17,
        menuBass: [196.0, 0, 196.0, 0, 220.0, 0, 196.0, 0],
        menuLead: [783.99, 783.99, 880.0, 783.99, 1046.5, 987.77, 0, 0],
        raceBass: [196.0, 293.66, 196.0, 293.66, 220.0, 329.63, 196.0, 293.66],
        raceLead: [783.99, 783.99, 880.0, 783.99, 1046.5, 987.77, 783.99, 0]
      };

      const isWinter = mapObj.id === 'winter' || mapObj.scenery === 'winter';
      const isRace = mode === 'race';
      const stepMs = isRace ? m.raceStepMs : m.menuStepMs;
      const cutoff = Math.min(1300, isRace ? m.cutoff : m.cutoff * 0.85);

      if (this.musicGain) {
        this.musicGain.gain.value = isRace ? Math.min(0.2, m.driveGain) : 0.14;
      }

      const tick = () => {
        if (this.muted || !this.ctx || !this.musicGain || this.activeMode !== mode) return;
        if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
          this.ctx.resume().catch(() => {});
        }

        try {
          const now = this.ctx.currentTime;
          const bassArr = isRace ? m.raceBass : m.menuBass;
          const leadArr = isRace ? m.raceLead : m.menuLead;
          const bassFreq = bassArr[this.stepIndex % bassArr.length];
          const leadFreq = leadArr[this.stepIndex % leadArr.length];
          const durSec = stepMs / 1000;

          if (bassFreq > 0) {
            const bOsc = this.ctx.createOscillator();
            const bFilter = this.ctx.createBiquadFilter();
            const bGain = this.ctx.createGain();

            bOsc.type = 'sine';
            bOsc.frequency.setValueAtTime(bassFreq, now);
            bFilter.type = 'lowpass';
            bFilter.frequency.setValueAtTime(isRace ? 420 : 320, now);

            bGain.gain.setValueAtTime(0.0001, now);
            bGain.gain.linearRampToValueAtTime(isRace ? 0.21 : 0.17, now + 0.03);
            bGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 1.15);

            bOsc.connect(bFilter);
            bFilter.connect(bGain);
            bGain.connect(this.musicGain);
            bOsc.start(now);
            bOsc.stop(now + durSec * 1.2);
          }

          if (leadFreq > 0) {
            const lOsc = this.ctx.createOscillator();
            const lFilter = this.ctx.createBiquadFilter();
            const lGain = this.ctx.createGain();

            lOsc.type = isWinter ? 'sine' : (isRace ? 'triangle' : 'sine');
            lOsc.frequency.setValueAtTime(leadFreq, now);
            lFilter.type = 'lowpass';
            lFilter.frequency.setValueAtTime(cutoff, now);

            lGain.gain.setValueAtTime(0.0001, now);
            lGain.gain.linearRampToValueAtTime(isWinter ? 0.125 : (isRace ? 0.11 : 0.09), now + 0.025);
            lGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 1.25);

            lOsc.connect(lFilter);
            lFilter.connect(lGain);
            lGain.connect(this.musicGain);
            lOsc.start(now);
            lOsc.stop(now + durSec * 1.3);

            // Мягкий колокольчик для зимней новогодней трассы
            if (isWinter && this.stepIndex % 2 === 0) {
              const bellOsc = this.ctx.createOscillator();
              const bellGain = this.ctx.createGain();
              bellOsc.type = 'sine';
              bellOsc.frequency.setValueAtTime(leadFreq * 2, now);
              bellGain.gain.setValueAtTime(0.0001, now);
              bellGain.gain.linearRampToValueAtTime(0.045, now + 0.015);
              bellGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 0.85);
              bellOsc.connect(bellGain);
              bellGain.connect(this.musicGain);
              bellOsc.start(now);
              bellOsc.stop(now + durSec * 0.9);
            }
          }

          if (isRace && this.stepIndex % 4 === 0) {
            const padOsc = this.ctx.createOscillator();
            const padGain = this.ctx.createGain();
            padOsc.type = 'sine';
            padOsc.frequency.setValueAtTime(bassFreq > 0 ? bassFreq * 2 : 392.0, now);
            padGain.gain.setValueAtTime(0.0001, now);
            padGain.gain.linearRampToValueAtTime(0.06, now + 0.08);
            padGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 2.2);
            padOsc.connect(padGain);
            padGain.connect(this.musicGain);
            padOsc.start(now);
            padOsc.stop(now + durSec * 2.3);
          }

          this.stepIndex += 1;
        } catch (_err) {}
      };

      tick();
      this.musicTimer = window.setInterval(tick, stepMs);
    }

    stopMusic() {
      this.activeMode = null;
      this.activeTrackId = null;
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    syncMusicState() {
      const desiredMode = this.getDesiredMusicMode();
      const currentTrackId = this.save.selectedMap;
      if (!desiredMode) {
        this.stopMusic();
        return;
      }
      if (this.activeMode !== desiredMode || this.activeTrackId !== currentTrackId) {
        this.startMusic(desiredMode, currentTrackId);
      }
    }

    playLaneShift() {
      this.playTone(330, 0.09, 'sine', 0.055, 440);
    }

    playCoin(combo = 1) {
      const base = 660 + Math.min(combo, 6) * 45;
      this.playTone(base, 0.12, 'sine', 0.07, base * 1.25, 0);
      this.playTone(base * 1.25, 0.14, 'sine', 0.05, base * 1.4, 0.05);
    }

    playPowerup() {
      this.playTone(523.25, 0.13, 'sine', 0.065, 659.25, 0);
      this.playTone(659.25, 0.14, 'sine', 0.065, 783.99, 0.07);
      this.playTone(783.99, 0.18, 'sine', 0.06, 1046.5, 0.14);
    }

    playNearMiss() {
      this.playTone(587.33, 0.12, 'sine', 0.055, 783.99, 0);
    }

    playTurbo() {
      this.playTone(261.63, 0.2, 'triangle', 0.07, 523.25, 0);
      this.playTone(392.0, 0.24, 'sine', 0.07, 783.99, 0.08);
    }

    playShieldBreak() {
      this.playTone(392.0, 0.18, 'sine', 0.075, 196.0, 0);
    }

    playCrash() {
      this.playTone(174.61, 0.28, 'triangle', 0.085, 73.42, 0);
    }
  }

  window.TurboSoftAudioEngine = SoftAudioEngine;
})();
