const SETTINGS_STORAGE_KEY = "reassemble_settings_v2";

export const DEFAULT_SETTINGS = {
  bindings: {
    interact: "e",
    ability: "q",
    timeline: "f",
    jump: " "
  },
  mouseSensitivity: 1.0,
  invertY: false,
  cameraSmoothing: true,
  cameraDistance: 7.2,
  cameraShake: true,
  master: 0.7,
  music: 0.45,
  sfx: 0.75,
  muted: false,
  quality: "high",
  shadowQuality: "medium",
  particleQuality: "high",
  ambientEffects: true,
  showFps: false,
  subtitles: true,
  textSize: "normal",
  highContrast: false,
  reduceFlashing: false,
  reduceParticles: false,
  objectiveHints: true
};

export class SettingsStore {
  constructor() {
    this.data = this.load();
  }

  load() {
    const base = structuredClone(DEFAULT_SETTINGS);
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;

      if (parsed.bindings && typeof parsed.bindings === "object") {
        for (const action of Object.keys(base.bindings)) {
          if (typeof parsed.bindings[action] === "string" && parsed.bindings[action].length > 0) {
            base.bindings[action] = parsed.bindings[action].toLowerCase();
          }
        }
      }
      for (const key of Object.keys(base)) {
        if (key === "bindings") continue;
        if (typeof parsed[key] === typeof base[key]) {
          base[key] = parsed[key];
        }
      }
      return base;
    } catch {
      return base;
    }
  }

  save() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage errors.
    }
  }

  resetDefaults() {
    this.data = structuredClone(DEFAULT_SETTINGS);
    this.save();
    return this.data;
  }
}
