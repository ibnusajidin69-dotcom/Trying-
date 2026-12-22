import test from "node:test";
import assert from "node:assert/strict";
import { stepTroops } from "../src/combat/troops.js";

const progress = {
  spearman: { levels: { damage: 1 }, rank3Unlocked: false },
  swordsman: { levels: { damage: 1 }, rank3Unlocked: false },
  shieldbearer: { levels: { physical_defense: 1 }, rank3Unlocked: false }
};

test("pasukan menyerang musuh dalam jangkauan", () => {
  const near = { x: 260, hp: 100 };
  const far = { x: 800, hp: 100 };
  stepTroops([near, far], progress, {}, 0.016, () => 1);
  assert.equal(near.hp, 100 - 14 - 11 - 3);
  assert.equal(near.x, 296);
  assert.equal(far.hp, 100);
});
