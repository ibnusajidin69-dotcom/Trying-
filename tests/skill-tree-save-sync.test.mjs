import test from "node:test";
import assert from "node:assert/strict";
import { createSaveEnvelope, verifySaveEnvelope, mergeSkillTreeSave } from "../src/save/skillTreeSaveSync.js";

test("SHA-256 & merge Rank 1-3", async () => {
  const localEnv = await createSaveEnvelope({ waveReached: 3, gold: 800, crystal: 5, troopProgress: { spearman: { levels: { damage: 20 }, rank3Unlocked: true } } }, "local");
  const cloudEnv = await createSaveEnvelope({ waveReached: 6, gold: 400, crystal: 12, troopProgress: { spearman: { levels: { damage: 10 }, rank3Unlocked: false } } }, "cloud");
  const res = await mergeSkillTreeSave(localEnv, cloudEnv);
  assert.equal((await verifySaveEnvelope(res.mergedEnvelope)).valid, true);
  assert.equal(res.mergedEnvelope.payload.troopProgress.spearman.rank3Unlocked, true);
  assert.equal(res.mergedEnvelope.payload.gold, 800);
});
