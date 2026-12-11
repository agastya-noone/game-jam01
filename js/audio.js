const SETTINGS_KEY = "reassemble_audio_settings_v1";

export class SoundSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambienceOsc = null;
    this.ambiencePad = null;
    this.ambienceGain = null;
    this.stepTimer = 0;
    this.warningTimer = 0;

    this.settings = this.loadSettings();
  }

  loadSettings() {
    const defaults = { master: 0.7, music: 0.45, sfx: 0.75, muted: false };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        master: typeof parsed.master === "number" ? parsed.master : defaults.master,
        music: typeof parsed.music === "number" ? parsed.music : defaults.music,
        sfx: typeof parsed.sfx === "number" ? parsed.sfx : defaults.sfx,
        muted: Boolean(parsed.muted)
      };
    } catch {
      return defaults;
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.startAmbience();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.master;
    this.masterGain.gain.setTargetAtTime(m, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.04);
  }

  setVolume(key, value) {
    this.settings[key] = value;
    this.applyVolumes();
    this.saveSettings();
  }

  setMuted(muted) {
    this.settings.muted = Boolean(muted);
    this.applyVolumes();
    this.saveSettings();
  }

  startAmbience() {
    if (!this.ctx || this.ambienceOsc) return;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.08;
    this.ambienceGain.connect(this.musicGain);

    this.ambienceOsc = this.ctx.createOscillator();
    this.ambienceOsc.type = "sine";
    this.ambienceOsc.frequency.value = 73.4; // D2
    this.ambienceOsc.connect(this.ambienceGain);
    this.ambienceOsc.start();

    this.ambiencePad = this.ctx.createOscillator();
    this.ambiencePad.type = "triangle";
    this.ambiencePad.frequency.value = 110; // A2
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.035;
    this.ambiencePad.connect(padGain);
    padGain.connect(this.musicGain);
    this.ambiencePad.start();
  }

  playTone(freq, duration, type = "sine", volume = 0.2, endFreq = null) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFootstep() {
    this.playTone(130, 0.06, "triangle", 0.08, 70);
  }

  playJump() {
    this.playTone(210, 0.16, "sine", 0.14, 420);
  }

  playInteract() {
    this.playTone(520, 0.09, "sine", 0.14, 660);
  }

  playPickup() {
    this.playTone(523.25, 0.12, "triangle", 0.18);
    setTimeout(() => this.playTone(659.25, 0.16, "triangle", 0.18), 80);
  }

  playAbility() {
    this.playTone(300, 0.28, "sawtooth", 0.1, 620);
  }

  playDialogue() {
    this.playTone(440, 0.05, "sine", 0.08, 490);
  }

  playTimelineShift() {
    this.playTone(220, 0.42, "sine", 0.2, 880);
    setTimeout(() => this.playTone(660, 0.35, "triangle", 0.12, 330), 120);
  }

  playTransformation() {
    this.playTone(261.63, 0.4, "triangle", 0.18);
    setTimeout(() => this.playTone(329.63, 0.4, "triangle", 0.18), 110);
    setTimeout(() => this.playTone(392.0, 0.55, "triangle", 0.2), 220);
  }

  playLevelComplete() {
    this.playTone(392.0, 0.22, "triangle", 0.2);
    setTimeout(() => this.playTone(493.88, 0.22, "triangle", 0.2), 120);
    setTimeout(() => this.playTone(587.33, 0.45, "triangle", 0.22), 240);
  }

  update(deltaTime, isMoving, onGround, worldState, robotPos) {
    if (!this.ctx || this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    const isPast = worldState.currentTimeline === "PAST";
    const isRestored = !isPast && worldState.screwsTightened;
    const baseFreq = isPast ? 98.0 : isRestored ? 110.0 : 73.4;
    const padFreq = isPast ? 146.83 : isRestored ? 164.81 : 103.83;
    this.ambienceOsc.frequency.setTargetAtTime(baseFreq, now, 0.4);
    this.ambiencePad.frequency.setTargetAtTime(padFreq, now, 0.4);

    if (isMoving && onGround) {
      this.stepTimer -= deltaTime;
      if (this.stepTimer <= 0) {
        this.playFootstep();
        this.stepTimer = 0.38;
      }
    } else {
      this.stepTimer = 0.08;
    }

    // Subtle nuclear plant warning ping when near the ruined reactor.
    if (!isPast && !worldState.screwsTightened && robotPos.z > 70) {
      this.warningTimer -= deltaTime;
      if (this.warningTimer <= 0) {
        this.playTone(740, 0.12, "sine", 0.06, 680);
        this.warningTimer = 2.4;
      }
    } else {
      this.warningTimer = 0.5;
    }
  }
}
