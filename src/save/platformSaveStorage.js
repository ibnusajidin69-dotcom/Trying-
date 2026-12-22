import { Preferences } from "@capacitor/preferences";
import { SAVE_SCHEMA_VERSION, createSaveEnvelope, verifySaveEnvelope } from "./skillTreeSaveSync.js";

export const SAVE_STORE_FILE = "hell-archer-save-v1.1.0.json";
export const SAVE_PREF_KEY = "hell_archer_save_envelope_v1_1_0";

function detectPlatform() {
  const win = globalThis.window;
  if (win && (win.__TAURI_INTERNALS__ || win.__TAURI__)) return "tauri";
  const cap = globalThis.Capacitor;
  if (cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) return "capacitor";
  return "web";
}

function parseEnvelopeJson(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function loadSaveEnvelope() {
  const platform = detectPlatform();
  let raw = null;
  if (platform === "capacitor") {
    raw = (await Preferences.get({ key: SAVE_PREF_KEY }))?.value ?? null;
  } else if (globalThis.localStorage) {
    raw = globalThis.localStorage.getItem(SAVE_PREF_KEY);
  }
  const envelope = parseEnvelopeJson(raw);
  if (!envelope) return { platform, envelope: null, corrupted: false, reason: "empty" };
  const check = await verifySaveEnvelope(envelope);
  if (!check.valid) return { platform, envelope: null, corrupted: true, reason: check.reason };
  return { platform, envelope, corrupted: false, reason: "ok" };
}

export async function saveSaveEnvelope(payloadOrEnvelope, source = "local") {
  const platform = detectPlatform();
  const isEnvelope = payloadOrEnvelope && typeof payloadOrEnvelope === "object" && payloadOrEnvelope.version === SAVE_SCHEMA_VERSION && payloadOrEnvelope.payload && typeof payloadOrEnvelope.checksum === "string";
  const envelope = isEnvelope ? payloadOrEnvelope : await createSaveEnvelope(payloadOrEnvelope, source);
  const check = await verifySaveEnvelope(envelope);
  if (!check.valid) throw new Error(`Menolak menyimpan envelope tidak valid: ${check.reason}`);
  const serialized = JSON.stringify(envelope);
  if (platform === "capacitor") {
    await Preferences.set({ key: SAVE_PREF_KEY, value: serialized });
    return { platform, envelope };
  }
  if (globalThis.localStorage) globalThis.localStorage.setItem(SAVE_PREF_KEY, serialized);
  return { platform, envelope };
}

export async function clearSaveEnvelope() {
  const platform = detectPlatform();
  if (platform === "capacitor") {
    await Preferences.remove({ key: SAVE_PREF_KEY });
  }
  if (globalThis.localStorage) globalThis.localStorage.removeItem(SAVE_PREF_KEY);
  return { platform, cleared: true };
}
