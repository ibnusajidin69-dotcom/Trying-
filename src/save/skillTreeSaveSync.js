export const SAVE_SCHEMA_VERSION = "1.1.0";

export const TROOP_MAX_LEVELS = {
  spearman: 55,
  shieldbearer: 60,
  swordsman: 50,
  archer: 45
};

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) sorted[key] = sortKeysDeep(value[key]);
    return sorted;
  }
  return value;
}

export function canonicalizeSavePayload(payload) {
  return JSON.stringify(sortKeysDeep(payload));
}

function fallbackDigestHex(input) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + (i & 0xff)), 0x85ebca6b) >>> 0;
  }
  return `fnv-${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

export async function computeSaveChecksumSha256(payload) {
  const canonical = canonicalizeSavePayload(payload);
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(canonical);
    const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
    return `sha256:${hex}`;
  }
  return fallbackDigestHex(canonical);
}

function normalizeLevels(troopId, rawLevels = {}) {
  const maxLv = TROOP_MAX_LEVELS[troopId] ?? 50;
  const out = {};
  for (const [branch, lv] of Object.entries(rawLevels)) {
    const num = Number.isFinite(Number(lv)) ? Math.floor(Number(lv)) : 1;
    out[branch] = Math.max(1, Math.min(maxLv, num));
  }
  return out;
}

function normalizePayload(raw = {}) {
  const troopProgress = {};
  for (const troopId of Object.keys(TROOP_MAX_LEVELS)) {
    const entry = raw.troopProgress?.[troopId] || {};
    troopProgress[troopId] = {
      levels: normalizeLevels(troopId, entry.levels),
      rank3Unlocked: Boolean(entry.rank3Unlocked)
    };
  }
  const upgrades = {};
  for (const [key, value] of Object.entries(raw.upgrades || {})) upgrades[key] = Math.max(0, Math.floor(Number(value) || 0));
  return {
    ...(raw.upgrades ? { upgrades } : {}),
    waveReached: Math.max(1, Math.floor(Number(raw.waveReached) || 1)),
    gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
    crystal: Math.max(0, Math.floor(Number(raw.crystal) || 0)),
    pityStreak: Math.max(0, Math.floor(Number(raw.pityStreak) || 0)),
    updatedAt: raw.updatedAt || new Date(0).toISOString(),
    troopProgress
  };
}

export async function createSaveEnvelope(payload, source = "local") {
  const normalized = normalizePayload(payload);
  const checksum = await computeSaveChecksumSha256(normalized);
  return { version: SAVE_SCHEMA_VERSION, source, updatedAt: normalized.updatedAt, checksum, payload: normalized };
}

export async function verifySaveEnvelope(envelope) {
  if (!envelope || typeof envelope !== "object") return { valid: false, reason: "Envelope kosong" };
  if (envelope.version !== SAVE_SCHEMA_VERSION) return { valid: false, reason: `Versi tidak cocok: ${envelope.version}` };
  if (!envelope.payload || typeof envelope.checksum !== "string") return { valid: false, reason: "Payload atau checksum hilang" };
  const expected = await computeSaveChecksumSha256(normalizePayload(envelope.payload));
  if (expected !== envelope.checksum) return { valid: false, reason: "Checksum SHA-256 tidak cocok (data korup)" };
  return { valid: true, reason: "OK" };
}

export async function mergeSkillTreeSave(localEnvelope, cloudEnvelope) {
  const localCheck = localEnvelope ? await verifySaveEnvelope(localEnvelope) : { valid: false, reason: "Tidak ada save lokal" };
  const cloudCheck = cloudEnvelope ? await verifySaveEnvelope(cloudEnvelope) : { valid: false, reason: "Tidak ada save cloud" };
  if (!localCheck.valid && !cloudCheck.valid) {
    throw new Error(`Kedua save tidak valid: local=${localCheck.reason}; cloud=${cloudCheck.reason}`);
  }
  if (localCheck.valid && !cloudCheck.valid) {
    return { mergedEnvelope: localEnvelope, strategy: "local_only_valid", conflicts: [{ field: "cloud", resolution: "rejected_corrupt", reason: cloudCheck.reason }] };
  }
  if (!localCheck.valid && cloudCheck.valid) {
    return { mergedEnvelope: cloudEnvelope, strategy: "cloud_only_valid", conflicts: [{ field: "local", resolution: "rejected_corrupt", reason: localCheck.reason }] };
  }

  const localP = normalizePayload(localEnvelope.payload);
  const cloudP = normalizePayload(cloudEnvelope.payload);
  const conflicts = [];
  const mergedTroopProgress = {};

  for (const troopId of Object.keys(TROOP_MAX_LEVELS)) {
    const lEntry = localP.troopProgress[troopId];
    const cEntry = cloudP.troopProgress[troopId];
    const branchKeys = new Set([...Object.keys(lEntry.levels), ...Object.keys(cEntry.levels)]);
    const mergedLevels = {};
    for (const branch of branchKeys) {
      const lLv = lEntry.levels[branch] ?? 1;
      const cLv = cEntry.levels[branch] ?? 1;
      const winner = Math.max(lLv, cLv);
      mergedLevels[branch] = winner;
      if (lLv !== cLv) conflicts.push({ field: `troopProgress.${troopId}.levels.${branch}`, local: lLv, cloud: cLv, resolved: winner, resolution: "max_level" });
    }
    const rank3Unlocked = Boolean(lEntry.rank3Unlocked || cEntry.rank3Unlocked);
    if (lEntry.rank3Unlocked !== cEntry.rank3Unlocked) {
      conflicts.push({ field: `troopProgress.${troopId}.rank3Unlocked`, local: lEntry.rank3Unlocked, cloud: cEntry.rank3Unlocked, resolved: rank3Unlocked, resolution: "union_crystal_ascension" });
    }
    mergedTroopProgress[troopId] = { levels: mergedLevels, rank3Unlocked };
  }

  const localTime = Date.parse(localP.updatedAt) || 0;
  const cloudTime = Date.parse(cloudP.updatedAt) || 0;
  const newestPayload = cloudTime > localTime ? cloudP : localP;
  const gold = Math.max(localP.gold, cloudP.gold);
  const crystal = Math.max(localP.crystal, cloudP.crystal);
  if (localP.gold !== cloudP.gold) conflicts.push({ field: "gold", local: localP.gold, cloud: cloudP.gold, resolved: gold, resolution: "max_balance" });
  if (localP.crystal !== cloudP.crystal) conflicts.push({ field: "crystal", local: localP.crystal, cloud: cloudP.crystal, resolved: crystal, resolution: "max_balance" });

  const upgrades = { ...localP.upgrades };
  for (const [key, value] of Object.entries(cloudP.upgrades || {})) upgrades[key] = Math.max(upgrades[key] || 0, value);

  const mergedPayload = {
    ...(Object.keys(upgrades).length ? { upgrades } : {}),
    waveReached: Math.max(localP.waveReached, cloudP.waveReached),
    gold,
    crystal,
    pityStreak: newestPayload.pityStreak,
    updatedAt: new Date(Math.max(localTime, cloudTime, Date.now())).toISOString(),
    troopProgress: mergedTroopProgress
  };
  const mergedEnvelope = await createSaveEnvelope(mergedPayload, "merged");
  return { mergedEnvelope, strategy: conflicts.length > 0 ? "merged_with_conflicts" : "identical", conflicts };
}
