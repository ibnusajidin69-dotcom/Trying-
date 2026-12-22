import { loadSaveEnvelope, saveSaveEnvelope } from "./save/platformSaveStorage.js";
import { TROOP_MAX_LEVELS } from "./save/skillTreeSaveSync.js";
import { TROOPS, stepTroops } from "./combat/troops.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let state = {
  waveReached: 1,
  gold: 600,
  crystal: 5,
  pityStreak: 0,
  updatedAt: new Date().toISOString(),
  troopProgress: {
    spearman: { levels: { damage: 1, piercing_damage: 1, piercing_chance: 1 }, rank3Unlocked: false },
    shieldbearer: { levels: { magic_defense: 1, physical_defense: 1, knockback_chance: 1 }, rank3Unlocked: false },
    swordsman: { levels: { damage: 1, defense: 1, critical_chance: 1 }, rank3Unlocked: false },
    archer: { levels: { damage: 1, attack_speed: 1, attack_range: 1 }, rank3Unlocked: false }
  }
};

let waveActive = false;
let castleHp = 100;
let enemies = [];
let arrows = [];
let shootCooldown = 0;
let troopCooldowns = {};

function spawnWave() {
  waveActive = true;
  enemies = [];
  arrows = [];
  troopCooldowns = {};
  const count = 4 + state.waveReached * 2;
  for (let i = 0; i < count; i++) {
    enemies.push({
      x: 920 + i * 70,
      y: 350 + (i % 3) * 32,
      hp: 40 + state.waveReached * 18,
      maxHp: 40 + state.waveReached * 18,
      speed: 42 + state.waveReached * 4
    });
  }
}

function getArcherStats() {
  const lv = state.troopProgress.archer.levels.damage || 1;
  const spd = state.troopProgress.archer.levels.attack_speed || 1;
  return {
    damage: 18 + lv * 4,
    interval: Math.max(0.18, 0.55 - spd * 0.01)
  };
}

function upgradeTroop(troopId, primaryBranch) {
  const entry = state.troopProgress[troopId];
  const maxLv = TROOP_MAX_LEVELS[troopId];
  const cost = 80 + (entry.levels[primaryBranch] || 1) * 15;
  if (state.gold < cost) return;
  if ((entry.levels[primaryBranch] || 1) >= maxLv) return;
  state.gold -= cost;
  entry.levels[primaryBranch] = (entry.levels[primaryBranch] || 1) + 1;
  if (entry.levels[primaryBranch] >= Math.floor(maxLv * 0.6)) {
    entry.rank3Unlocked = true;
  }
  state.updatedAt = new Date().toISOString();
  saveSaveEnvelope(state, "local");
}

function update(dt) {
  if (!waveActive) return;

  shootCooldown -= dt;
  const archer = getArcherStats();
  if (shootCooldown <= 0 && enemies.length > 0) {
    const target = enemies.reduce((near, e) => (e.x < near.x ? e : near));
    const dx = target.x - 140;
    const dy = target.y - 9 - 270;
    const dist = Math.hypot(dx, dy) || 1;
    arrows.push({ x: 140, y: 270, vx: (dx / dist) * 600, vy: (dy / dist) * 600, dmg: archer.damage });
    shootCooldown = archer.interval;
  }

  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.x > 980) {
      arrows.splice(i, 1);
      continue;
    }
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (Math.hypot(a.x - e.x, a.y - e.y) < 28) {
        e.hp -= a.dmg;
        arrows.splice(i, 1);
        break;
      }
    }
  }

  stepTroops(enemies, state.troopProgress, troopCooldowns, dt);

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.hp <= 0) {
      enemies.splice(i, 1);
      state.gold += 35 + state.waveReached * 5;
      continue;
    }
    e.x -= e.speed * dt;
    if (e.x <= 150) {
      castleHp = Math.max(0, castleHp - 8);
      enemies.splice(i, 1);
    }
  }

  if (castleHp <= 0) {
    // Kastil hancur: wave gagal, nomor wave tidak naik.
    waveActive = false;
    enemies = [];
    arrows = [];
    saveSaveEnvelope(state, "local");
    return;
  }

  if (enemies.length === 0) {
    waveActive = false;
    state.waveReached += 1;
    state.crystal += 1;
    state.updatedAt = new Date().toISOString();
    saveSaveEnvelope(state, "local");
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Sky / Nordic dark backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#0b111d");
  grad.addColorStop(1, "#1e293b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Ground
  ctx.fillStyle = "#161b24";
  ctx.fillRect(0, 400, canvas.width, 140);

  // Castle Wall
  ctx.fillStyle = "#334155";
  ctx.fillRect(40, 210, 110, 195);
  ctx.fillStyle = "#475569";
  ctx.fillRect(55, 190, 80, 30);

  // Archer on wall
  ctx.fillStyle = "#5ce1e6";
  ctx.fillRect(108, 250, 18, 36);

  // Pasukan garis depan (mengayun saat baru menyerang)
  for (const [troopId, troop] of Object.entries(TROOPS)) {
    const attacking = waveActive && (troopCooldowns[troopId] || 0) > troop.interval - 0.15;
    const x = troop.x + (attacking ? 8 : 0);
    ctx.fillStyle = troop.color;
    ctx.fillRect(x - 10, 370, 20, 32);
    ctx.fillRect(x - 7, 358, 14, 11);
    if (troopId === "spearman") ctx.fillRect(x, 380, attacking ? 70 : 30, 3);
    if (troopId === "swordsman") ctx.fillRect(x + 8, attacking ? 378 : 360, attacking ? 24 : 4, attacking ? 4 : 24);
    if (troopId === "shieldbearer") ctx.fillRect(x + 12, 364, 8, 38);
  }

  // Enemies
  for (const e of enemies) {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(e.x - 14, e.y - 26, 28, 34);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(e.x - 16, e.y - 34, 32, 5);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(e.x - 16, e.y - 34, 32 * Math.max(0, e.hp / e.maxHp), 5);
  }

  // Arrows
  ctx.fillStyle = "#facc15";
  for (const a of arrows) {
    ctx.fillRect(a.x, a.y, 16, 3);
  }

  // HUD text
  ctx.fillStyle = "#5ce1e6";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText(`HELL ARCHER v1.1.0  |  Wave ${state.waveReached}  |  HP Kastil: ${castleHp}%`, 24, 38);

  ctx.fillStyle = "#e6edf7";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`Gold: ${state.gold}  |  Crystal: ${state.crystal}`, 24, 64);

  const tp = state.troopProgress;
  ctx.fillText(
    `Spearman Lv.${tp.spearman.levels.damage} (${tp.spearman.rank3Unlocked ? "R3" : "R1-2"}) | ` +
    `Shieldbearer Lv.${tp.shieldbearer.levels.physical_defense} | ` +
    `Swordsman Lv.${tp.swordsman.levels.damage} | ` +
    `Archer Lv.${tp.archer.levels.damage}`,
    24,
    88
  );
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

document.getElementById("btnStart").addEventListener("click", () => {
  if (!waveActive) {
    if (castleHp <= 0) castleHp = 100;
    spawnWave();
  }
});
document.getElementById("btnUpSpear").addEventListener("click", () => upgradeTroop("spearman", "damage"));
document.getElementById("btnUpShield").addEventListener("click", () => upgradeTroop("shieldbearer", "physical_defense"));
document.getElementById("btnUpSword").addEventListener("click", () => upgradeTroop("swordsman", "damage"));
document.getElementById("btnUpArcher").addEventListener("click", () => upgradeTroop("archer", "damage"));

document.getElementById("btnSave").addEventListener("click", async () => {
  state.updatedAt = new Date().toISOString();
  await saveSaveEnvelope(state, "local");
});

loadSaveEnvelope().then((res) => {
  if (res.envelope) state = res.envelope.payload;
  requestAnimationFrame(loop);
});
