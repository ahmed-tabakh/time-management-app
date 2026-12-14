// src/lib/chime.js
// A tiny Web Audio helper so the Pomodoro chime keeps working even when the
// timer finishes while the user is on another page (the store, not the
// Pomodoro component, owns the timer lifecycle).
//
// No external audio files: every preset is synthesised with the Web Audio API.

let audioContext = null;

const getAudioContext = () => {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Keep even 100% volume gentle. Individual note peaks are mixed below this.
const MASTER_LEVEL = 0.45;

export const SOUND_OPTIONS = [
  { id: "chime", label: "Soft Chime" },
  { id: "bell", label: "Zen Bell" },
  { id: "digital", label: "Digital Ping" },
  { id: "harp", label: "Gentle Harp" },
];

/**
 * Call from a user gesture (e.g. pressing Start) so the browser allows the
 * AudioContext to play sound later, even after navigation.
 */
export const primeAudio = () => {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch (error) {
    console.warn("Could not initialise audio context:", error);
  }
};

// Backwards-compatible alias for older callers.
export const primeChime = primeAudio;

const createTone = (
  ctx,
  destination,
  { frequency, start, duration, peak, type = "sine", attack = 0.015 }
) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const end = start + Math.max(duration, attack + 0.05);

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  // Exponential ramps need a non-zero floor.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain).connect(destination);
  osc.start(start);
  osc.stop(end + 0.05);
};

// Soft Chime: warm two-tone major interval (C5 -> E5) with a gentle harmonic.
const playSoftChime = (ctx, master, now, pitch, level) => {
  [
    { freq: 523.25, start: 0, duration: 0.9 },
    { freq: 659.25, start: 0.12, duration: 1.0 },
  ].forEach((note) => {
    createTone(ctx, master, {
      frequency: note.freq * pitch,
      start: now + note.start,
      duration: note.duration,
      peak: 0.24 * level,
      type: "triangle",
      attack: 0.02,
    });
    createTone(ctx, master, {
      frequency: note.freq * 2 * pitch,
      start: now + note.start,
      duration: note.duration * 0.55,
      peak: 0.05 * level,
      type: "sine",
      attack: 0.03,
    });
  });
};

// Zen Bell: resonant fundamental plus inharmonic overtones with a long decay.
const playZenBell = (ctx, master, now, pitch, level) => {
  const fundamental = 392 * pitch; // G4, warm and calming
  [
    { ratio: 1, peak: 0.28, decay: 2.8 },
    { ratio: 2, peak: 0.08, decay: 2.2 },
    { ratio: 2.76, peak: 0.06, decay: 1.8 },
    { ratio: 5.4, peak: 0.025, decay: 1.2 },
  ].forEach((partial) => {
    createTone(ctx, master, {
      frequency: fundamental * partial.ratio,
      start: now,
      duration: partial.decay,
      peak: partial.peak * level,
      type: "sine",
      attack: 0.008,
    });
  });
};

// Digital Ping: three crisp, softly rounded pulses.
const playDigitalPing = (ctx, master, now, pitch, level) => {
  [0, 0.16, 0.32].forEach((offset) => {
    createTone(ctx, master, {
      frequency: 880 * pitch,
      start: now + offset,
      duration: 0.11,
      peak: 0.18 * level,
      type: "triangle",
      attack: 0.005,
    });
    createTone(ctx, master, {
      frequency: 1760 * pitch,
      start: now + offset,
      duration: 0.08,
      peak: 0.035 * level,
      type: "sine",
      attack: 0.004,
    });
  });
};

// Gentle Harp: soft ascending C5-E5-G5 arpeggio with plucked decay.
const playGentleHarp = (ctx, master, now, pitch, level) => {
  [523.25, 659.25, 783.99].forEach((freq, index) => {
    const start = now + index * 0.12;
    createTone(ctx, master, {
      frequency: freq * pitch,
      start,
      duration: 1.1,
      peak: 0.2 * level,
      type: "triangle",
      attack: 0.008,
    });
    createTone(ctx, master, {
      frequency: freq * 2 * pitch,
      start,
      duration: 0.6,
      peak: 0.04 * level,
      type: "sine",
      attack: 0.01,
    });
  });
};

const PRESETS = {
  chime: playSoftChime,
  bell: playZenBell,
  digital: playDigitalPing,
  harp: playGentleHarp,
};

/**
 * Play a completion sound.
 *
 * @param {object|boolean} [options] Options object. A boolean is still accepted
 *   for backwards compatibility (true = work session, false = break session).
 * @param {string} [options.soundType] One of SOUND_OPTIONS ids.
 * @param {number} [options.volume] 0..1, where 0 is muted.
 * @param {string} [options.kind] "work" | "break". Break sessions play a
 *   slightly lower, softer variant.
 */
export const playChime = (options = {}) => {
  const normalized =
    typeof options === "boolean"
      ? { soundType: "chime", volume: 0.7, kind: options ? "work" : "break" }
      : options || {};

  const {
    soundType = "chime",
    volume = 0.7,
    kind = "work",
  } = normalized;

  const safeVolume = clamp(Number(volume), 0, 1);
  if (!Number.isFinite(safeVolume) || safeVolume <= 0) return;

  let ctx;
  try {
    ctx = getAudioContext();
  } catch (error) {
    console.warn("Could not play chime:", error);
    return;
  }
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;

  // Single master gain scales the whole mix cleanly.
  const master = ctx.createGain();
  master.gain.setValueAtTime(safeVolume * MASTER_LEVEL, now);
  master.connect(ctx.destination);

  const isBreak = kind === "break";
  const pitch = isBreak ? 0.84 : 1;
  const level = isBreak ? 0.85 : 1;
  const preset = PRESETS[soundType] || PRESETS.chime;

  try {
    preset(ctx, master, now, pitch, level);
  } catch (error) {
    console.warn("Could not play chime:", error);
  }
};
