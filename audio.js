// Hybrid Audio Engine: Memuat file CC0 di assets/audio/ jika ada, atau fallback Web Audio API organik
export class HybridAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;
    this.files = {};
    this.bgmLobby = null;
    this.bgmRace = null;
    this.engineAudio = null;
    this.engineOsc = null;
    this.engineGain = null;

    this._preloadFiles();
  }

  _preloadFiles() {
    const manifest = {
      bgm_lobby: "assets/audio/bgm_lobby.mp3",
      bgm_race: "assets/audio/bgm_race.mp3",
      sfx_pop: "assets/audio/sfx_pop.mp3",
      sfx_engine: "assets/audio/sfx_engine.mp3",
      sfx_drift: "assets/audio/sfx_drift.mp3",
      sfx_boost: "assets/audio/sfx_boost.mp3",
      sfx_hop: "assets/audio/sfx_hop.mp3",
      sfx_thud: "assets/audio/sfx_thud.mp3",
      sfx_chime: "assets/audio/sfx_chime.mp3"
    };

    Object.entries(manifest).forEach(([key, src]) => {
      const a = new Audio();
      a.preload = "auto";
      a.src = src;
      a.addEventListener("canplaythrough", () => {
        this.files[key] = a;
      }, { once: true });
      a.addEventListener("error", () => {
        // File belum diisi oleh user -> otomatis pakai sintesis Web Audio API
      }, { once: true });
    });
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopAllMusic();
      this.stopEngine();
    }
    return this.enabled;
  }

  stopAllMusic() {
    [this.bgmLobby, this.bgmRace].forEach((m) => {
      if (m) {
        m.pause();
        m.currentTime = 0;
      }
    });
  }

  playMusic(mode) {
    if (!this.enabled) return;
    this.unlock();
    this.stopAllMusic();

    const target = mode === "lobby" ? this.files.bgm_lobby : this.files.bgm_race;
    if (target) {
      target.loop = true;
      target.volume = 0.34;
      target.play().catch(() => {});
      if (mode === "lobby") this.bgmLobby = target;
      else this.bgmRace = target;
    }
  }

  _playFileClone(key, volume = 0.55, playbackRate = 1.0) {
    const base = this.files[key];
    if (!base) return false;
    try {
      const clone = base.cloneNode();
      clone.volume = volume;
      clone.playbackRate = playbackRate;
      clone.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  _synthTone(freqStart, freqEnd, dur, type = "sine", peak = 0.12, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, freqEnd), t0 + dur);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, t0);

    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  playPop() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_pop", 0.5, 1.0)) return;
    this._synthTone(340, 690, 0.075, "sine", 0.11);
  }

  playPickup() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_pop", 0.65, 1.25)) return;
    this._synthTone(420, 740, 0.07, "sine", 0.12, 0);
    this._synthTone(620, 980, 0.09, "triangle", 0.11, 0.055);
  }

  playBoost() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_boost", 0.65, 1.0)) return;
    this._synthTone(180, 620, 0.25, "triangle", 0.14);
  }

  playHop() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_hop", 0.6, 1.0)) return;
    this._synthTone(260, 540, 0.13, "sine", 0.13);
  }

  playThud() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_thud", 0.6, 1.0)) return;
    this._synthTone(145, 52, 0.14, "triangle", 0.15);
  }

  playChime() {
    if (!this.enabled) return;
    if (this._playFileClone("sfx_chime", 0.6, 1.0)) return;
    this._synthTone(523.25, 523.25, 0.12, "sine", 0.11, 0);
    this._synthTone(659.25, 659.25, 0.12, "sine", 0.11, 0.09);
    this._synthTone(783.99, 783.99, 0.2, "triangle", 0.12, 0.18);
  }

  updateEngine(speedRatio, isRacing) {
    if (!this.enabled || !isRacing) {
      this.stopEngine();
      return;
    }

    if (this.files.sfx_engine) {
      if (!this.engineAudio) {
        this.engineAudio = this.files.sfx_engine;
        this.engineAudio.loop = true;
        this.engineAudio.volume = 0.22;
        this.engineAudio.play().catch(() => {});
      }
      this.engineAudio.playbackRate = 0.78 + Math.min(1.1, speedRatio) * 0.65;
      return;
    }

    this.unlock();
    if (!this.ctx) return;

    if (!this.engineOsc) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 54;
      filter.type = "lowpass";
      filter.frequency.value = 220;
      gain.gain.value = 0.035;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineGain = gain;
    }

    const targetFreq = 48 + Math.min(1.2, speedRatio) * 62;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
  }

  stopEngine() {
    if (this.engineAudio) {
      this.engineAudio.pause();
      this.engineAudio = null;
    }
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch {}
      this.engineOsc = null;
      this.engineGain = null;
    }
  }
}
