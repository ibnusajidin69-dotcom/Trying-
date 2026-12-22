// Toko: tab kategori di kiri, daftar item, lalu panel detail dengan bar statistik.
import { BOWS, TOWERS, UPGRADES, buyUpgrade, unlockItem, equip, equipped, isOwned, itemLevel, getLevel, upgradeCost, bowStats, towerStats, maxWallHp } from "../game/battle.js";

const TABS = [
  { icon: "🏹", items: BOWS },
  { icon: "🗼", items: TOWERS },
  { icon: "⚒️", items: ["strength", "agility", "multishot", "repel", "critical", "fatal", "wall"] },
  { icon: "🔮", items: ["mana", "moat"] },
  { icon: "🛡️", items: ["spearman", "shieldbearer", "swordsman"] }
];
const ICONS = {
  bowWind: "🌿", bowFire: "🔥", bowIce: "❄️", towerWind: "🌪️", towerFire: "🌋", towerIce: "🧊",
  strength: "➶", agility: "⚡", multishot: "⋙", repel: "👢", critical: "💥", fatal: "☠️", wall: "🏰",
  mana: "📕", moat: "♨️", spearman: "🔱", shieldbearer: "🛡️", swordsman: "⚔️"
};

export function createShop({ save, onChange, onFight }) {
  const $ = (id) => document.getElementById(id);
  let tab = 0;
  let selected = BOWS[0];
  $("start").addEventListener("click", onFight);

  const button = (label, className, action, disabled = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = label;
    b.className = className;
    b.disabled = disabled;
    b.addEventListener("click", action);
    return b;
  };
  const stat = (name, value, max) =>
    `<div><div class="bar"><i style="width:${Math.min(100, (value / max) * 100)}%"></i></div><div class="row"><span>${name}</span><span>${value}</span></div></div>`;

  function stats(id) {
    const u = UPGRADES[id];
    if (BOWS.includes(id)) {
      const s = bowStats(save, id);
      return stat("Damage Busur", s.damage, 280) + stat("Kecepatan Tembak", Math.round(100 / s.interval), 850) + stat("Level", itemLevel(save, id), 10);
    }
    if (TOWERS.includes(id)) {
      const s = towerStats(save, id);
      return stat("Damage Menara", s.damage, 80) + stat("Kecepatan Tembak", Math.round(100 / s.interval), 120) + stat("Level", itemLevel(save, id), 10);
    }
    const extra = id === "wall" ? stat("HP Tembok", maxWallHp(save), 850) : "";
    return stat("Level", getLevel(save, id), u.max) + extra;
  }

  function render(message) {
    if (message !== undefined) $("result").textContent = message;
    $("shopMoney").textContent = `🪙 ${save.gold}   💎 ${save.crystal}`;
    $("tabs").replaceChildren(...TABS.map((t, i) =>
      button(t.icon, i === tab ? "on" : "", () => { tab = i; selected = t.items[0]; render(""); })));
    $("items").replaceChildren(...TABS[tab].items.map((id) => {
      const worn = id === equipped(save, BOWS) || id === equipped(save, TOWERS);
      const cls = [id === selected ? "on" : "", isOwned(save, id) ? "" : "locked"].join(" ");
      const b = button(`${ICONS[id]}<small>${UPGRADES[id].name}${worn ? " ✓" : ""}${isOwned(save, id) ? "" : " 🔒"}</small>`, cls, () => { selected = id; render(); });
      b.dataset.id = id;
      return b;
    }));

    const u = UPGRADES[selected];
    const owned = isOwned(save, selected);
    const level = getLevel(save, selected);
    const item = BOWS.includes(selected) || TOWERS.includes(selected);
    const shownLevel = item ? itemLevel(save, selected) : level;
    $("detail").innerHTML = `<h2>${u.name}</h2><div class="body"><div class="art">${ICONS[selected]}<b>${owned ? "Lv." + shownLevel : "Terkunci"}</b></div><div class="stats">${stats(selected)}</div></div><div class="actions"></div><p>${u.desc}</p>`;
    const actions = $("detail").querySelector(".actions");
    const changed = (ok) => { if (ok) { onChange(); render(""); } };
    if (!owned) {
      actions.append(button(`BUKA 💎 ${u.unlock}`, "up", () => changed(unlockItem(save, selected)), save.crystal < u.unlock));
      return;
    }
    if (item) {
      const worn = selected === equipped(save, BOWS) || selected === equipped(save, TOWERS);
      actions.append(button(worn ? "DIPAKAI" : "PAKAI", "eq", () => changed(equip(save, selected)), worn));
    }
    const full = level >= u.max;
    const cost = upgradeCost(save, selected);
    const up = button(full ? "MAKS" : `UPGRADE 🪙 ${cost}`, "up", () => changed(buyUpgrade(save, selected)), full || save.gold < cost);
    up.id = "upgrade";
    actions.append(up);
  }

  return { render };
}
