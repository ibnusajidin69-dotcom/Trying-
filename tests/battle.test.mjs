import test from "node:test";
import assert from "node:assert/strict";
import { createSaveEnvelope, verifySaveEnvelope } from "../src/save/skillTreeSaveSync.js";
import { createBattle, stepBattle, buyUpgrade, castSpell, maxWallHp, unlockItem, equipped, BOWS } from "../src/game/battle.js";

const fresh = async (extra = {}) => (await createSaveEnvelope({ gold: 5000, ...extra })).payload;

test("upgrade tersimpan dan lolos verifikasi", async () => {
  const save = await fresh();
  assert.equal(buyUpgrade(save, "wall"), true);
  const env = await createSaveEnvelope(save);
  assert.equal(env.payload.upgrades.wall, 1);
  assert.equal((await verifySaveEnvelope(env)).valid, true);
  assert.equal(maxWallHp(env.payload), 125);
});

test("panah membunuh musuh dan wave selesai", async () => {
  const save = await fresh();
  const battle = createBattle(save);
  while (battle.status === "playing" && battle.time < 200) {
    const e = battle.enemies[0];
    stepBattle(battle, save, 1 / 60, { aim: e ? { x: e.x, y: e.y } : null }, () => 0.5);
  }
  assert.equal(battle.status, "won");
  assert.equal(save.waveReached, 2);
  assert.ok(battle.earned > 0);
});

test("tanpa menembak di wave tinggi tembok hancur; sihir memakai mana", async () => {
  const save = await fresh({ waveReached: 10 });
  const battle = createBattle(save);
  assert.equal(castSpell(battle, "ice"), true);
  assert.equal(battle.mana, 35);
  assert.equal(castSpell(battle, "ice"), false);
  while (battle.status === "playing" && battle.time < 300) stepBattle(battle, save, 1 / 60, {}, () => 0.5);
  assert.equal(battle.status, "lost");
});

test("busur terkunci dibuka dengan kristal lalu dipakai", async () => {
  const save = await fresh({ crystal: 8 });
  assert.equal(buyUpgrade(save, "bowFire"), false);
  assert.equal(unlockItem(save, "bowFire"), true);
  assert.equal(save.crystal, 0);
  const env = await createSaveEnvelope(save);
  assert.equal(equipped(env.payload, BOWS), "bowFire");
});
