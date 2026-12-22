// Pasukan garis depan. Posisi x dan jangkauan dalam koordinat canvas (960x540).
export const TROOPS = {
  swordsman: { x: 172, y: 130, range: 270, interval: 0.7, color: "#f97316" },
  spearman: { x: 186, y: 270, range: 350, interval: 1.1, color: "#a78bfa" },
  shieldbearer: { x: 180, y: 415, range: 275, interval: 2.2, color: "#94a3b8" }
};

export function getTroopStats(troopId, progress) {
  const { levels, rank3Unlocked } = progress[troopId];
  if (troopId === "spearman") {
    return { damage: 8 + (levels.damage || 1) * 3, targets: rank3Unlocked ? 3 : 2 };
  }
  if (troopId === "swordsman") {
    return { damage: 10 + (levels.damage || 1) * 4, critChance: 0.2, targets: 1 };
  }
  const lv = levels.physical_defense || 1;
  return { damage: 2 + lv, knockback: Math.min(90, 34 + lv * 2 + (rank3Unlocked ? 12 : 0)), targets: 1 };
}

// Mengurangi HP / mendorong musuh. Musuh mati (hp <= 0) dibersihkan oleh pemanggil.
export function stepTroops(enemies, progress, cooldowns, dt, random = Math.random) {
  for (const [troopId, troop] of Object.entries(TROOPS)) {
    cooldowns[troopId] = Math.max(0, (cooldowns[troopId] || 0) - dt);
    if (cooldowns[troopId] > 0) continue;
    const inRange = enemies.filter((e) => e.hp > 0 && e.x <= troop.range && (e.y === undefined || Math.abs(e.y - troop.y) <= 95)).sort((a, b) => a.x - b.x);
    if (inRange.length === 0) continue;
    const stats = getTroopStats(troopId, progress);
    for (const enemy of inRange.slice(0, stats.targets)) {
      const crit = stats.critChance && random() < stats.critChance;
      enemy.hp -= crit ? stats.damage * 2 : stats.damage;
      if (stats.knockback) enemy.x += stats.knockback;
    }
    cooldowns[troopId] = troop.interval;
  }
}
