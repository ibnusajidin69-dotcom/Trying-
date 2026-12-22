import test from "node:test";
import assert from "node:assert/strict";
import { loadSaveEnvelope, saveSaveEnvelope, clearSaveEnvelope } from "../src/save/platformSaveStorage.js";

test("Web fallback storage save/load/clear", async () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
  await saveSaveEnvelope({ waveReached: 2, gold: 300, crystal: 1 }, "local");
  const loaded = await loadSaveEnvelope();
  assert.equal(loaded.envelope.payload.gold, 300);
  await clearSaveEnvelope();
  assert.equal((await loadSaveEnvelope()).envelope, null);
});
