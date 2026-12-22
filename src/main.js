import { loadSaveEnvelope, saveSaveEnvelope } from "./save/platformSaveStorage.js";
import { createSaveEnvelope } from "./save/skillTreeSaveSync.js";
import { BOW, SPELLS, UPGRADES, createBattle, stepBattle, castSpell, buyUpgrade, getLevel, upgradeCost, maxWallHp } from "./game/battle.js";
import { makeBackground, drawCastle, drawArcher, drawArrow, drawTroops, drawEnemy, createEffects } from "./game/render.js";

const $ = (id) => document.getElementById(id);
const canvas = $("game");
const ctx = canvas.getContext("2d");
const fx = createEffects();

let save;
let battle = null;
let view = { scale: 1, width: 960, offsetY: 0 };
let background;
let aim = null;
let lastAngle = 0;
let pendingSpell = null;
let auto = false;
let paused = false;

function resize() {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const scale = Math.min(h / 540, w / 960);
  view = { scale: scale * dpr, width: w / scale, offsetY: (h / scale - 540) * dpr * scale };
  background = makeBackground(view.width, view.scale);
  if (battle) battle.width = view.width;
  document.body.classList.toggle("portrait", h > w);
}

function toWorld(ev) {
  const r = canvas.getBoundingClientRect();
  const k = canvas.width / r.width;
  return { x: ((ev.clientX - r.left) * k) / view.scale, y: ((ev.clientY - r.top) * k - view.offsetY) / view.scale };
}

const persist = () => {
  save.updatedAt = new Date().toISOString();
  return saveSaveEnvelope(save, "local").catch((err) => console.error("Gagal menyimpan", err));
};

function renderShop() {
  $("shopInfo").textContent = `Wave ${save.waveReached}  •  🪙 ${save.gold}  •  💎 ${save.crystal}  •  Tembok ${maxWallHp(save)} HP`;
  $("grid").replaceChildren(...Object.entries(UPGRADES).map(([id, u]) => {
    const level = getLevel(save, id);
    const full = level >= u.max;
    const cost = upgradeCost(save, id);
    const b = document.createElement("button");
    b.className = "card";
    b.dataset.id = id;
    b.disabled = full || save.gold < cost;
    b.innerHTML = `<strong>${u.name}</strong><small>${u.desc}</small><span>Lv.${level} · ${full ? "MAKS" : "🪙 " + cost}</span>`;
    b.addEventListener("click", () => { if (buyUpgrade(save, id)) { persist(); renderShop(); } });
    return b;
  }));
}

function showShop(message = "") {
  $("result").textContent = message;
  $("shop").hidden = false;
  $("hud").hidden = true;
  renderShop();
}

function startWave() {
  battle = createBattle(save, view.width);
  fx.reset();
  aim = null;
  pendingSpell = null;
  paused = false;
  $("shop").hidden = true;
  $("hud").hidden = false;
  $("pause").textContent = "⏸";
}

function updateHud() {
  $("wave").textContent = `Wave ${battle.wave}`;
  $("gold").textContent = `🪙 ${save.gold}`;
  $("hpBar").style.width = `${(battle.wallHp / battle.wallMax) * 100}%`;
  $("hpText").textContent = `Tembok ${Math.ceil(battle.wallHp)}`;
  $("manaBar").style.width = `${battle.mana}%`;
  $("manaText").textContent = `Mana ${Math.floor(battle.mana)}`;
  $("left").textContent = `Musuh ${battle.queue.length + battle.enemies.length}`;
  for (const [id, s] of Object.entries(SPELLS)) {
    const b = $("spell-" + id);
    const cd = battle.spellCd[id];
    b.disabled = cd > 0 || battle.mana < s.cost;
    b.classList.toggle("armed", pendingSpell === id);
    b.querySelector("span").textContent = cd > 0 ? `${Math.ceil(cd)} dtk` : `${s.cost} mana`;
  }
}

function autoTarget() {
  if (!battle.enemies.length) return null;
  const e = battle.enemies.reduce((a, b) => (b.x < a.x ? b : a));
  return e.x < view.width ? { x: e.x, y: e.y } : null;
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.033, (now - lastTime) / 1000));
  lastTime = now;
  const playing = battle && battle.status === "playing" && !paused;
  const target = aim || (auto && playing ? autoTarget() : null);
  if (playing) {
    stepBattle(battle, save, dt, { aim: target });
    fx.consume(battle.events);
    updateHud();
    if (battle.status !== "playing") {
      const won = battle.status === "won";
      const msg = won ? `Wave ${battle.wave} selesai! +${battle.earned} emas` : `Tembok hancur! Emas tetap didapat: +${battle.earned}`;
      persist();
      setTimeout(() => showShop(msg), 900);
    }
  }
  if (target) lastAngle = Math.atan2(target.y - BOW.y, Math.max(20, target.x - BOW.x));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0d0716";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(background, fx.shakeOffset(), view.offsetY);
  ctx.setTransform(view.scale, 0, 0, view.scale, fx.shakeOffset(), view.offsetY);
  drawCastle(ctx, now / 1000, getLevel(save, "tower"), getLevel(save, "moat"));
  drawArcher(ctx, lastAngle, Boolean(target));
  const enemies = battle ? [...battle.enemies].sort((a, b) => a.y - b.y) : [];
  for (const e of enemies) drawEnemy(ctx, e, battle.freeze > 0 && e.type !== "boss");
  drawTroops(ctx, battle);
  if (battle) for (const a of battle.arrows) drawArrow(ctx, a);
  fx.draw(ctx, paused ? 0 : dt, view.width);
  requestAnimationFrame(loop);
}

canvas.addEventListener("pointerdown", (ev) => {
  if (!battle || paused) return;
  const p = toWorld(ev);
  if (pendingSpell) {
    castSpell(battle, pendingSpell, p.x, p.y);
    pendingSpell = null;
    return;
  }
  canvas.setPointerCapture(ev.pointerId);
  aim = p;
});
canvas.addEventListener("pointermove", (ev) => { if (aim) aim = toWorld(ev); });
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { aim = null; });

for (const [id, s] of Object.entries(SPELLS)) {
  $("spell-" + id).addEventListener("click", () => {
    if (s.targeted) pendingSpell = pendingSpell === id ? null : id;
    else castSpell(battle, id);
  });
}
$("auto").addEventListener("click", () => { auto = !auto; $("auto").classList.toggle("armed", auto); });
$("pause").addEventListener("click", () => { paused = !paused; $("pause").textContent = paused ? "▶" : "⏸"; });
$("start").addEventListener("click", startWave);
window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => { if (document.hidden) { aim = null; if (save) persist(); } });

loadSaveEnvelope().catch(() => ({ envelope: null })).then(async (res) => {
  save = res.envelope?.payload || (await createSaveEnvelope({ gold: 300 })).payload;
  resize();
  showShop();
  requestAnimationFrame(loop);
});
