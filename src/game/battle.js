// Logika pertarungan murni (tanpa DOM). Tinggi dunia 540, lebar mengikuti layar (min 960).
import { stepTroops } from "../combat/troops.js";

export const BOW = { x: 112, y: 270 };
export const TOWER = { x: 70, y: 430 };
export const BOWS = ["bowWind", "bowFire", "bowIce"];
export const TOWERS = ["towerWind", "towerFire", "towerIce"];
export const WALL_X = 152;

export const ENEMY_TYPES = {
  skeleton: { hp: 1, speed: 1, r: 22, damage: 5, gold: 1 },
  imp: { hp: 0.6, speed: 1.7, r: 18, damage: 3, gold: 1 },
  brute: { hp: 2.8, speed: 0.65, r: 32, damage: 12, gold: 3 },
  wraith: { hp: 1.2, speed: 1.2, r: 24, damage: 6, gold: 2, flying: true },
  boss: { hp: 16, speed: 0.4, r: 60, damage: 25, gold: 20 }
};

export const SPELLS = {
  fire: { name: "Api", cost: 30, cooldown: 6, radius: 130, targeted: true },
  ice: { name: "Es", cost: 25, cooldown: 12 },
  bolt: { name: "Petir", cost: 35, cooldown: 9 }
};

export const UPGRADES = {
  bowWind: { name: "Busur Angin", desc: "Menembak lebih cepat.", max: 9, base: 120, step: 90 },
  bowFire: { name: "Busur Api", desc: "Ledakan api mengenai musuh di sekitar.", max: 10, base: 200, step: 120, unlock: 8 },
  bowIce: { name: "Busur Es", desc: "Panah memperlambat musuh.", max: 10, base: 200, step: 120, unlock: 12 },
  towerWind: { name: "Menara Angin", desc: "Serangan memantul ke musuh lain.", max: 9, base: 160, step: 110 },
  towerFire: { name: "Menara Api", desc: "Bola api meledak di area.", max: 10, base: 220, step: 130, unlock: 10 },
  towerIce: { name: "Menara Es", desc: "Membekukan langkah musuh.", max: 10, base: 220, step: 130, unlock: 14 },
  strength: { name: "Panah Besi", desc: "Damage semua busur naik.", max: 45, base: 90, step: 28, troop: "archer", branch: "damage" },
  agility: { name: "Kelincahan", desc: "Menembak lebih cepat.", max: 30, base: 110, step: 40, troop: "archer", branch: "attack_speed" },
  multishot: { name: "Multi Panah", desc: "Tambah 1 panah per tembakan.", max: 4, base: 600, step: 900 },
  repel: { name: "Repel", desc: "Panah mendorong musuh mundur.", max: 10, base: 180, step: 110 },
  critical: { name: "Power Shot", desc: "+4% peluang damage 2x.", max: 12, base: 150, step: 100 },
  fatal: { name: "Fatal Blow", desc: "+1% bunuh seketika (bukan bos).", max: 10, base: 300, step: 200 },
  wall: { name: "Benteng", desc: "+25 HP tembok.", max: 30, base: 120, step: 60 },
  mana: { name: "Buku Sihir", desc: "Mana pulih lebih cepat.", max: 15, base: 150, step: 90 },
  moat: { name: "Parit Lava", desc: "Membakar musuh dekat tembok.", max: 10, base: 400, step: 250 },
  spearman: { name: "Spearman", desc: "Menusuk beberapa musuh", max: 55, base: 80, step: 25, troop: "spearman", branch: "damage" },
  shieldbearer: { name: "Shieldbearer", desc: "Mendorong musuh mundur", max: 60, base: 80, step: 25, troop: "shieldbearer", branch: "physical_defense" },
  swordsman: { name: "Swordsman", desc: "Tebasan dengan critical", max: 50, base: 80, step: 25, troop: "swordsman", branch: "damage" }
};

export function getLevel(save, id) {
  const u = UPGRADES[id];
  if (u.troop) return save.troopProgress[u.troop].levels[u.branch] || 1;
  return save.upgrades?.[id] || 0;
}

export const isOwned = (save, id) => !UPGRADES[id].unlock || getLevel(save, id) > 0;
export const itemLevel = (save, id) => getLevel(save, id) + (UPGRADES[id].unlock ? 0 : 1);
export const equipped = (save, list) => list[save.upgrades?.[list === BOWS ? "eqBow" : "eqTower"] || 0];

export function equip(save, id) {
  const list = BOWS.includes(id) ? BOWS : TOWERS;
  if (!isOwned(save, id)) return false;
  save.upgrades = { ...save.upgrades, [list === BOWS ? "eqBow" : "eqTower"]: list.indexOf(id) };
  return true;
}

export function unlockItem(save, id) {
  const price = UPGRADES[id].unlock;
  if (isOwned(save, id) || save.crystal < price) return false;
  save.crystal -= price;
  save.upgrades = { ...save.upgrades, [id]: 1 };
  return equip(save, id);
}

export function bowStats(save, id = equipped(save, BOWS)) {
  const lv = itemLevel(save, id);
  const wind = id === "bowWind" ? 0.02 + lv * 0.008 : 0;
  return {
    damage: 18 + getLevel(save, "strength") * 5 + lv * 3,
    interval: Math.max(0.12, 0.5 - getLevel(save, "agility") * 0.012 - wind)
  };
}

export function towerStats(save, id = equipped(save, TOWERS)) {
  const lv = itemLevel(save, id);
  return { damage: 6 + lv * 7, interval: 1.7 - lv * 0.08, bounces: 1 + Math.floor(lv / 5) };
}

export function upgradeCost(save, id) {
  const u = UPGRADES[id];
  return u.base + (getLevel(save, id) - (u.troop ? 1 : 0)) * u.step;
}

export function buyUpgrade(save, id) {
  const u = UPGRADES[id];
  const level = getLevel(save, id);
  const cost = upgradeCost(save, id);
  if (level >= u.max || save.gold < cost || !isOwned(save, id)) return false;
  save.gold -= cost;
  if (u.troop) {
    const entry = save.troopProgress[u.troop];
    entry.levels[u.branch] = level + 1;
    if (level + 1 >= Math.floor(u.max * 0.6)) entry.rank3Unlocked = true;
  } else {
    save.upgrades = { ...save.upgrades, [id]: level + 1 };
  }
  return true;
}

export const maxWallHp = (save) => 100 + getLevel(save, "wall") * 25;

export function buildWave(wave) {
  const list = [];
  const count = 7 + wave * 2;
  for (let i = 0; i < count; i++) {
    let type = "skeleton";
    if (wave >= 2 && i % 4 === 2) type = "imp";
    if (wave >= 3 && i % 6 === 4) type = "brute";
    if (wave >= 4 && i % 5 === 3) type = "wraith";
    list.push(type);
  }
  if (wave % 5 === 0) list.splice(Math.floor(count / 2), 0, "boss");
  return list;
}

export function createBattle(save, width = 960) {
  const wave = save.waveReached;
  return {
    wave, width, time: 0, status: "playing",
    queue: buildWave(wave), spawnTimer: 0.5,
    enemies: [], arrows: [], events: [],
    wallHp: maxWallHp(save), wallMax: maxWallHp(save),
    mana: 60, spellCd: { fire: 0, ice: 0, bolt: 0 },
    shootCd: 0, towerCd: 1, freeze: 0, troopCooldowns: {},
    earned: 0, spawned: 0
  };
}

function spawn(battle, type, random) {
  const t = ENEMY_TYPES[type];
  const w = battle.wave;
  const hp = Math.round((34 + w * 14 + w * w * 2.2) * t.hp);
  battle.enemies.push({
    type, hp, maxHp: hp, r: t.r,
    x: battle.width + t.r + 10,
    y: type === "boss" ? 270 : 90 + random() * 390,
    speed: (30 + Math.min(40, w * 1.6)) * t.speed,
    attackCd: 0.6, slow: 0, phase: random() * 6, flash: 0
  });
}

function hit(battle, enemy, damage, kind) {
  enemy.hp -= damage;
  enemy.flash = 0.1;
  battle.events.push({ kind, x: enemy.x, y: enemy.y - enemy.r, damage: Math.round(damage) });
}

export function castSpell(battle, id, x, y) {
  const spell = SPELLS[id];
  if (battle.status !== "playing" || battle.spellCd[id] > 0 || battle.mana < spell.cost) return false;
  battle.mana -= spell.cost;
  battle.spellCd[id] = spell.cooldown;
  const power = 70 + battle.wave * 22;
  if (id === "fire") {
    for (const e of battle.enemies) if (Math.hypot(e.x - x, e.y - y) <= spell.radius + e.r) hit(battle, e, power * 1.6, "burn");
    battle.events.push({ kind: "fire", x, y });
  } else if (id === "ice") {
    battle.freeze = 4;
    for (const e of battle.enemies) hit(battle, e, power * 0.35, "frost");
    battle.events.push({ kind: "ice" });
  } else {
    const targets = [...battle.enemies].sort((a, b) => b.hp - a.hp).slice(0, 5);
    for (const e of targets) {
      hit(battle, e, power * 1.4, "spark");
      battle.events.push({ kind: "bolt", x: e.x, y: e.y });
    }
  }
  return true;
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

// input.aim = {x, y} selama layar disentuh, atau null.
export function stepBattle(battle, save, dt, input = {}, random = Math.random) {
  if (battle.status !== "playing") return;
  battle.time += dt;
  battle.freeze = Math.max(0, battle.freeze - dt);
  battle.mana = Math.min(100, battle.mana + (2.5 + getLevel(save, "mana") * 0.5) * dt);
  for (const k of Object.keys(battle.spellCd)) battle.spellCd[k] = Math.max(0, battle.spellCd[k] - dt);

  battle.spawnTimer -= dt;
  if (battle.queue.length && battle.spawnTimer <= 0) {
    spawn(battle, battle.queue.shift(), random);
    battle.spawned++;
    battle.spawnTimer = Math.max(0.4, 1.5 - battle.wave * 0.05);
  }

  const bowId = equipped(save, BOWS);
  const bow = bowStats(save, bowId);
  battle.shootCd -= dt;
  if (input.aim && battle.shootCd <= 0) {
    const base = Math.atan2(input.aim.y - BOW.y, Math.max(20, input.aim.x - BOW.x));
    const n = 1 + getLevel(save, "multishot");
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.07;
      battle.arrows.push({ x: BOW.x, y: BOW.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, damage: bow.damage, element: bowId });
    }
    battle.shootCd = bow.interval;
    battle.events.push({ kind: "shoot" });
  }

  battle.towerCd -= dt;
  const reachable = battle.enemies.filter((e) => e.hp > 0 && e.x < battle.width);
  if (battle.towerCd <= 0 && reachable.length) {
    const towerId = equipped(save, TOWERS);
    const tower = towerStats(save, towerId);
    reachable.sort((a, b) => a.x - b.x);
    const first = reachable[0];
    let targets = [first];
    if (towerId === "towerWind") targets = reachable.slice(0, 1 + tower.bounces);
    if (towerId === "towerFire") targets = reachable.filter((e) => Math.hypot(e.x - first.x, e.y - first.y) < 70);
    let from = TOWER;
    for (const target of targets) {
      hit(battle, target, tower.damage, towerId === "towerIce" ? "frost" : "spark");
      if (towerId === "towerIce") target.slow = 2;
      battle.events.push({ kind: "towerShot", x1: from.x, y1: from.y - 34, x: target.x, y: target.y, element: towerId });
      if (towerId === "towerWind") from = { x: target.x, y: target.y + 34 };
    }
    battle.towerCd = tower.interval;
  }

  for (let i = battle.arrows.length - 1; i >= 0; i--) {
    const a = battle.arrows[i];
    const px = a.x, py = a.y;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    let target = null;
    for (const e of battle.enemies) {
      if (e.hp > 0 && segmentDistance(e.x, e.y, px, py, a.x, a.y) <= e.r && (!target || e.x < target.x)) target = e;
    }
    if (target) {
      const crit = random() < getLevel(save, "critical") * 0.04;
      if (target.type !== "boss" && random() < getLevel(save, "fatal") * 0.01) hit(battle, target, target.hp, "fatal");
      else hit(battle, target, crit ? a.damage * 2 : a.damage, crit ? "crit" : "blood");
      if (target.type !== "boss") target.x += getLevel(save, "repel") * 2.5;
      if (a.element === "bowIce") target.slow = 1.5;
      if (a.element === "bowFire") {
        for (const e of battle.enemies) if (e !== target && Math.hypot(e.x - target.x, e.y - target.y) < 60) hit(battle, e, a.damage * 0.4, "burn");
        battle.events.push({ kind: "splash", x: target.x, y: target.y });
      }
      battle.arrows.splice(i, 1);
    } else if (a.x > battle.width + 30 || a.y > 570 || a.y < -30) {
      battle.arrows.splice(i, 1);
    }
  }

  stepTroops(battle.enemies, save.troopProgress, battle.troopCooldowns, dt, random);

  const moat = getLevel(save, "moat");
  for (const e of battle.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    const flying = ENEMY_TYPES[e.type].flying;
    e.slow = Math.max(0, e.slow - dt);
    if (moat && !flying && e.x < 300) e.hp -= moat * 6 * dt;
    if (battle.freeze > 0 && e.type !== "boss") continue;
    e.phase += dt * 7;
    const stop = WALL_X + e.r;
    if (e.x > stop) e.x = Math.max(stop, e.x - e.speed * (battle.freeze > 0 ? 0.4 : e.slow > 0 ? 0.55 : 1) * dt);
    else {
      e.attackCd -= dt;
      if (e.attackCd <= 0) {
        battle.wallHp = Math.max(0, battle.wallHp - ENEMY_TYPES[e.type].damage);
        e.attackCd = 1.2;
        battle.events.push({ kind: "wall", x: WALL_X, y: e.y });
      }
    }
  }

  for (let i = battle.enemies.length - 1; i >= 0; i--) {
    const e = battle.enemies[i];
    if (e.hp > 0) continue;
    const gold = ENEMY_TYPES[e.type].gold * (12 + battle.wave * 2);
    save.gold += gold;
    battle.earned += gold;
    battle.events.push({ kind: "death", x: e.x, y: e.y, type: e.type, gold });
    battle.enemies.splice(i, 1);
  }

  if (battle.wallHp <= 0) battle.status = "lost";
  else if (!battle.queue.length && !battle.enemies.length) {
    battle.status = "won";
    save.waveReached += 1;
    save.crystal += battle.wave % 5 === 0 ? 3 : 1;
  }
}
