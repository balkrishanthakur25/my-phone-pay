export const SOUNDBOX_STORAGE_KEY = "payflow_soundbox_v1";
const MAX_CUSTOM_AUDIO_BYTES = 10 * 1024 * 1024;
const AUDIO_EXT_PATTERN = /\.(mp3|wav|ogg|m4a|aac|webm)$/i;

export function normalizeSoundboxSettings(value = {}) {
  const volume = Number(value.volume ?? 0.7);
  return {
    enabled: value.enabled !== false,
    volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.7,
    language: value.language === "hi-IN" ? "hi-IN" : "en-IN"
  };
}

export function readSoundboxSettings(storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    return normalizeSoundboxSettings(JSON.parse(store?.getItem(SOUNDBOX_STORAGE_KEY) || "{}"));
  } catch {
    return normalizeSoundboxSettings();
  }
}

export function saveSoundboxSettings(settings, storage) {
  try {
    const store = storage ?? globalThis.localStorage;
    store?.setItem(SOUNDBOX_STORAGE_KEY, JSON.stringify(normalizeSoundboxSettings(settings)));
    return Boolean(store);
  } catch {
    return false;
  }
}

/**
 * Automatic spoken payment-received announcements are disabled.
 */
export function buildDemoAnnouncement() {
  return null;
}

export function createAnnouncementGate({ storage, maxAgeMs = 15 * 60 * 1000 } = {}) {
  const announced = new Map();
  const getStorage = () => storage ?? globalThis.localStorage;
  const restore = () => {
    try {
      const saved = JSON.parse(getStorage()?.getItem("payflow_announced_demo_v1") || "[]");
      const cutoff = Date.now() - maxAgeMs;
      if (Array.isArray(saved)) {
        saved.forEach(([id, timestamp]) => {
          if (typeof id === "string" && Number.isFinite(timestamp) && timestamp >= cutoff) announced.set(id, timestamp);
        });
      }
    } catch { /* Storage may be disabled or contain old/corrupt values. */ }
  };
  restore();
  return {
    claim(previewId) {
      if (typeof previewId !== "string" || !previewId || announced.has(previewId)) return false;
      const now = Date.now();
      for (const [id, timestamp] of announced) if (timestamp < now - maxAgeMs) announced.delete(id);
      announced.set(previewId, now);
      try { getStorage()?.setItem("payflow_announced_demo_v1", JSON.stringify([...announced])); } catch { /* In-memory deduplication still applies. */ }
      return true;
    }
  };
}

export function validateDemoResponse(result, expected) {
  if (!result || result.mode !== "mock" || result.status !== "simulated" || result.processed !== false) {
    throw new Error("Unrecognized payment state");
  }
  const payment = result.payment;
  const outcome = result.outcome;
  if (!payment || !["success", "failed", "pending", "cancelled"].includes(outcome)
    || typeof payment.party !== "string"
    || payment.party !== (expected.party || "")
    || payment.detail !== (expected.detail || "")
    || Number(payment.amount) !== Number(expected.amount)
    || typeof payment.previewId !== "string" || !payment.previewId
    || typeof payment.recordedAt !== "string" || !Number.isFinite(Date.parse(payment.recordedAt))
    || typeof payment.demoTransactionId !== "string" || !payment.demoTransactionId.startsWith("DEMO-")) {
    throw new Error("The demo service did not return complete confirmation details");
  }
  return { outcome, payment };
}

export function getDemoOutcomeScreen(outcome) {
  return outcome === "success" ? "result" : outcome;
}

/**
 * Default payment-received tones and automatic voice announcements are disabled.
 */
export function playDemoOutcome() {
  return { tonePlayed: false, speechQueued: false };
}

/**
 * Validates a user-selected custom audio file for manual UI preview.
 */
export function validateCustomAudioFile(file) {
  if (!file || typeof file !== "object") {
    return { valid: false, message: "Select a valid audio file." };
  }
  const type = typeof file.type === "string" ? file.type : "";
  const name = typeof file.name === "string" ? file.name.trim() : "";
  const hasAudioExt = AUDIO_EXT_PATTERN.test(name);
  const isAudio = type ? type.startsWith("audio/") : hasAudioExt;
  if (!isAudio) {
    return { valid: false, message: "Only audio files (MP3, WAV, OGG, M4A) are supported." };
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return { valid: false, message: "Audio file must be under 10 MB." };
  }
  return { valid: true, name: name || "Custom audio" };
}

/**
 * Plays a user-selected custom audio file strictly as an explicit UI preview.
 */
export function previewCustomAudio(audioUrl, settings, { AudioClass = globalThis.Audio } = {}) {
  if (!audioUrl || typeof audioUrl !== "string") {
    return { played: false, reason: "no_audio" };
  }
  if (!settings?.enabled) {
    return { played: false, reason: "disabled" };
  }
  const volume = normalizeSoundboxSettings(settings).volume;
  if (volume <= 0 || typeof AudioClass !== "function") {
    return { played: false, reason: volume <= 0 ? "muted" : "unsupported" };
  }
  try {
    const player = new AudioClass(audioUrl);
    player.volume = volume;
    const maybePromise = player.play?.();
    if (maybePromise && typeof maybePromise.catch === "function") {
      maybePromise.catch(() => {});
    }
    return { played: true, player };
  } catch {
    return { played: false, reason: "error" };
  }
}

/**
 * Manages manual custom audio preview with duplicate-playback prevention and load error handling.
 */
export function createCustomAudioController({ AudioClass = globalThis.Audio } = {}) {
  let activePlayer = null;
  let playing = false;

  const stop = () => {
    if (activePlayer) {
      try {
        activePlayer.pause?.();
        if ("currentTime" in activePlayer) activePlayer.currentTime = 0;
      } catch { /* Ignore cleanup errors on detached audio elements. */ }
    }
    activePlayer = null;
    playing = false;
  };

  return {
    isPlaying: () => playing,
    stop,
    play(audioUrl, settings, { onEnd, onError } = {}) {
      if (playing) {
        return { played: false, reason: "already_playing" };
      }
      if (!audioUrl || typeof audioUrl !== "string") {
        return { played: false, reason: "no_audio" };
      }
      if (!settings?.enabled) {
        return { played: false, reason: "disabled" };
      }
      const volume = normalizeSoundboxSettings(settings).volume;
      if (volume <= 0 || typeof AudioClass !== "function") {
        return { played: false, reason: volume <= 0 ? "muted" : "unsupported" };
      }

      try {
        const player = new AudioClass(audioUrl);
        player.volume = volume;
        player.preload = "auto";
        if ("playsInline" in player) player.playsInline = true;
        activePlayer = player;
        playing = true;

        const finish = () => {
          if (activePlayer === player) {
            activePlayer = null;
            playing = false;
          }
          onEnd?.();
        };

        const fail = () => {
          if (activePlayer === player) {
            activePlayer = null;
            playing = false;
          }
          onError?.("Could not load or play custom audio.");
        };

        player.addEventListener?.("ended", finish, { once: true });
        player.addEventListener?.("error", fail, { once: true });

        const maybePromise = player.play?.();
        if (maybePromise && typeof maybePromise.catch === "function") {
          maybePromise.catch(fail);
        }
        return { played: true, player };
      } catch {
        activePlayer = null;
        playing = false;
        onError?.("Could not load or play custom audio.");
        return { played: false, reason: "error" };
      }
    }
  };
}
