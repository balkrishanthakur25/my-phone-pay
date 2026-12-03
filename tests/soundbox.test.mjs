import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SOUNDBOX_STORAGE_KEY,
  buildDemoAnnouncement,
  createAnnouncementGate,
  createCustomAudioController,
  getDemoOutcomeScreen,
  normalizeSoundboxSettings,
  playDemoOutcome,
  previewCustomAudio,
  readSoundboxSettings,
  saveSoundboxSettings,
  validateCustomAudioFile,
  validateDemoResponse
} from "../admin-panel/src/soundbox.js";

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function response(outcome = "success", overrides = {}) {
  return {
    mode: "mock", status: "simulated", processed: false, outcome,
    payment: {
      previewId: "preview-123", demoTransactionId: "DEMO-123", party: "Shop",
      amount: 125.5, detail: "shop@bank", recordedAt: "2026-12-02T10:00:00.000Z",
      ...overrides
    }
  };
}

test("backend response validator accepts all four demo outcomes", () => {
  for (const outcome of ["success", "failed", "pending", "cancelled"]) {
    assert.equal(validateDemoResponse(response(outcome), { party: "Shop", detail: "shop@bank", amount: 125.5 }).outcome, outcome);
  }
});

test("only a backend success result selects the demo success screen", () => {
  assert.equal(getDemoOutcomeScreen("success"), "result");
  assert.equal(getDemoOutcomeScreen("failed"), "failed");
  assert.equal(getDemoOutcomeScreen("pending"), "pending");
  assert.equal(getDemoOutcomeScreen("cancelled"), "cancelled");
});

test("backend response validator rejects incomplete, unprocessed, or mismatched responses", () => {
  const expected = { party: "Shop", detail: "shop@bank", amount: 125.5 };
  for (const invalid of [
    { ...response(), processed: true },
    { ...response(), mode: "live" },
    { ...response(), outcome: "unknown" },
    { ...response(), payment: { ...response().payment, amount: 1 } },
    { ...response(), payment: { ...response().payment, party: "Someone else" } },
    { ...response(), payment: { ...response().payment, demoTransactionId: "TXN-123" } },
    { ...response(), payment: { ...response().payment, recordedAt: "not-a-date" } },
    { ...response(), payment: { ...response().payment, previewId: "" } }
  ]) assert.throws(() => validateDemoResponse(invalid, expected));
  assert.throws(() => validateDemoResponse(null, expected));
});

test("default spoken announcements and default payment-received tones are completely disabled", () => {
  assert.equal(buildDemoAnnouncement("success", 1250.5, "en-IN"), null);
  assert.equal(buildDemoAnnouncement("success", 1250.5, "hi-IN"), null);
  assert.equal(buildDemoAnnouncement("failed", 5), null);
  assert.equal(buildDemoAnnouncement("pending", 5), null);

  let spoken = 0;
  let oscillatorCount = 0;
  class Utterance { constructor() {} }
  const result = playDemoOutcome("success", 125.5, { enabled: true, volume: 1, language: "en-IN" }, {
    audioContext: { state: "running", createOscillator() { oscillatorCount += 1; } },
    speechSynthesis: { cancel() {}, speak() { spoken += 1; } },
    SpeechSynthesisUtterance: Utterance
  });
  assert.deepEqual(result, { tonePlayed: false, speechQueued: false });
  assert.equal(spoken, 0);
  assert.equal(oscillatorCount, 0);
});

test("announcement gate prevents repeats across page reloads for separate demo responses", () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const gate = createAnnouncementGate({ storage });
  assert.equal(gate.claim("preview-1"), true);
  assert.equal(gate.claim("preview-1"), false);
  assert.equal(gate.claim("preview-2"), true);
  const reloadedGate = createAnnouncementGate({ storage });
  assert.equal(reloadedGate.claim("preview-1"), false);
  assert.equal(reloadedGate.claim("preview-2"), false);
  assert.equal(reloadedGate.claim("preview-3"), true);
  values.set("payflow_announced_demo_v1", JSON.stringify([["old-preview", 1]]));
  assert.equal(createAnnouncementGate({ storage }).claim("old-preview"), true);
  assert.equal(reloadedGate.claim(""), false);
});

test("soundbox preferences persist across reads and are normalized safely", () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.equal(saveSoundboxSettings({ enabled: false, volume: 0.35, language: "hi-IN" }, storage), true);
  assert.equal(values.has(SOUNDBOX_STORAGE_KEY), true);
  assert.deepEqual(readSoundboxSettings(storage), { enabled: false, volume: 0.35, language: "hi-IN" });
  assert.deepEqual(normalizeSoundboxSettings({ enabled: true, volume: 4, language: "fr-FR" }), { enabled: true, volume: 1, language: "en-IN" });
  assert.deepEqual(normalizeSoundboxSettings({ volume: "bad" }), { enabled: true, volume: 0.7, language: "en-IN" });
  const brokenStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.deepEqual(readSoundboxSettings(brokenStorage), { enabled: true, volume: 0.7, language: "en-IN" });
  assert.equal(saveSoundboxSettings({}, brokenStorage), false);
});

test("validateCustomAudioFile accepts audio files and rejects invalid or oversized files", () => {
  assert.deepEqual(validateCustomAudioFile({ name: "chime.mp3", type: "audio/mpeg", size: 4096 }), {
    valid: true,
    name: "chime.mp3"
  });
  assert.deepEqual(validateCustomAudioFile({ name: "tone.wav", type: "", size: 1024 }), {
    valid: true,
    name: "tone.wav"
  });
  assert.equal(validateCustomAudioFile({ name: "photo.png", type: "image/png", size: 1024 }).valid, false);
  assert.equal(validateCustomAudioFile({ name: "huge.mp3", type: "audio/mpeg", size: 11 * 1024 * 1024 }).valid, false);
});

test("previewCustomAudio plays user audio only as manual UI preview when enabled and unmuted", () => {
  const calls = [];
  class FakeAudio {
    constructor(url) {
      this.url = url;
      this.volume = 1;
      calls.push(this);
    }
    play() {
      this.played = true;
      return Promise.resolve();
    }
  }

  assert.equal(previewCustomAudio("", { enabled: true, volume: 0.8 }, { AudioClass: FakeAudio }).played, false);
  assert.equal(previewCustomAudio("blob:test", { enabled: false, volume: 0.8 }, { AudioClass: FakeAudio }).played, false);
  assert.equal(previewCustomAudio("blob:test", { enabled: true, volume: 0 }, { AudioClass: FakeAudio }).played, false);

  const ok = previewCustomAudio("blob:test", { enabled: true, volume: 0.5 }, { AudioClass: FakeAudio });
  assert.equal(ok.played, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "blob:test");
  assert.equal(calls[0].volume, 0.5);
  assert.equal(calls[0].played, true);
});

test("PaymentResult keeps a single bottom DEMO badge without repeated header demo notices", () => {
  const appSource = fs.readFileSync(path.join(projectRoot, "admin-panel/src/App.jsx"), "utf8");
  const resultSection = appSource.slice(
    appSource.indexOf("function PaymentResult("),
    appSource.indexOf("function DetailsDialog(")
  );
  assert.match(resultSection, /className="bottom-demo-badge">DEMO<\/span>/);
  assert.equal(resultSection.includes("DEMO PREVIEW"), false);
  assert.equal(resultSection.includes("success-demo-reference"), false);
  assert.equal(resultSection.includes("success-demo-tag"), false);
});

test("bundled custom audio asset exists as MP3 and plays only via manual Preview Sound button", () => {
  const assetPath = path.join(projectRoot, "admin-panel/public/sounds/custom-preview.mp3");
  const bytes = fs.readFileSync(assetPath);
  assert.ok(bytes.length > 0);
  assert.equal(bytes.subarray(0, 3).toString("ascii"), "ID3");

  const appSource = fs.readFileSync(path.join(projectRoot, "admin-panel/src/App.jsx"), "utf8");
  assert.match(appSource, /\/sounds\/custom-preview\.mp3/);
  assert.match(appSource, />Preview Sound<\/button>/);

  const startPaymentSection = appSource.slice(
    appSource.indexOf("const startPayment ="),
    appSource.indexOf("const retryPayment =")
  );
  assert.equal(startPaymentSection.includes("previewCustomAudio"), false);
  assert.equal(startPaymentSection.includes("playDemoOutcome"), false);
});

test("createCustomAudioController prevents duplicate playback and handles audio load errors", async () => {
  const players = [];
  class FakeEventAudio {
    constructor(url) {
      this.url = url;
      this.volume = 1;
      this.listeners = new Map();
      this.paused = false;
      this.currentTime = 1;
      players.push(this);
    }
    addEventListener(type, fn) {
      this.listeners.set(type, fn);
    }
    play() {
      if (this.url === "broken.mp3") {
        return Promise.reject(new Error("decode error"));
      }
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    emit(type) {
      this.listeners.get(type)?.();
    }
  }

  const controller = createCustomAudioController({ AudioClass: FakeEventAudio });
  const first = controller.play("/sounds/custom-preview.mp3", { enabled: true, volume: 0.7 });
  assert.equal(first.played, true);
  assert.equal(controller.isPlaying(), true);

  // Duplicate tap while playing is blocked
  const duplicate = controller.play("/sounds/custom-preview.mp3", { enabled: true, volume: 0.7 });
  assert.deepEqual(duplicate, { played: false, reason: "already_playing" });
  assert.equal(players.length, 1);

  // After playback ends, another manual preview is allowed
  players[0].emit("ended");
  assert.equal(controller.isPlaying(), false);

  let errorMsg = "";
  const broken = controller.play("broken.mp3", { enabled: true, volume: 0.7 }, {
    onError: (msg) => { errorMsg = msg; }
  });
  assert.equal(broken.played, true);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(controller.isPlaying(), false);
  assert.match(errorMsg, /Could not load or play custom audio/i);

  // stop() resets active playback
  controller.play("/sounds/custom-preview.mp3", { enabled: true, volume: 0.7 });
  assert.equal(controller.isPlaying(), true);
  controller.stop();
  assert.equal(controller.isPlaying(), false);
});
