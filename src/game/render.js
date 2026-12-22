// Semua gambar dibuat dengan kode (vektor), jadi tajam di layar beresolusi tinggi.
import { TROOPS } from "../combat/troops.js";
import { BOW, TOWER } from "./battle.js";

const TAU = Math.PI * 2;

function circle(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, w, color) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round";
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// Medan dilihat dari atas; digambar sekali ke canvas terpisah.
export function makeBackground(width, scale) {
  const cv = document.createElement("canvas");
  cv.width = Math.round(width * scale); cv.height = Math.round(540 * scale);
  const c = cv.getContext("2d");
  c.scale(scale, scale);
  const rnd = seeded(7);
  c.fillStyle = "#170c10"; c.fillRect(0, 0, width, 540);
  for (let row = -1; row < 9; row++) {
    for (let col = 0; col * 92 < width; col++) {
      const x = col * 92 + (row % 2) * 46 + rnd() * 14, y = row * 68 + rnd() * 14;
      const l = 14 + rnd() * 7;
      const pts = [x + rnd() * 14, y + rnd() * 10, x + 46, y - rnd() * 8, x + 88 - rnd() * 12, y + rnd() * 14,
        x + 84, y + 60 - rnd() * 10, x + 40, y + 66 - rnd() * 8, x + rnd() * 10, y + 56];
      poly(c, pts, `hsl(${350 + rnd() * 22}, 22%, ${l}%)`);
    }
  }
  for (let i = 0; i < 11; i++) {
    let x = 210 + rnd() * (width - 260), y = 30 + rnd() * 480;
    glow(c, x + 30, y, 60, "rgba(255,90,20,.28)");
    for (let j = 0; j < 5; j++) {
      const nx = x + 10 + rnd() * 20, ny = y + rnd() * 30 - 15;
      line(c, x, y, nx, ny, 4 - j * 0.6, "#ff7a2a"); x = nx; y = ny;
    }
  }
  const shade = c.createRadialGradient(width / 2, 270, 180, width / 2, 270, width * 0.65);
  shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.6)");
  c.fillStyle = shade; c.fillRect(0, 0, width, 540);
  return cv;
}

function drawFlame(c, x, y, s, t) {
  glow(c, x, y - s, s * 4, "rgba(255,130,30,.4)");
  const f = Math.sin(t * 11 + x) * s * 0.2;
  poly(c, [x - s, y, x - s * 0.5, y - s * 1.3, x + f, y - s * 2.6, x + s * 0.55, y - s * 1.2, x + s, y], "#ff6a1f");
  poly(c, [x - s * 0.5, y, x + f * 0.5, y - s * 1.5, x + s * 0.5, y], "#ffd166");
}

export const ELEMENT_COLORS = { bowWind: "#7ee081", bowFire: "#ff8a3d", bowIce: "#8fdcff", towerWind: "#7ee081", towerFire: "#ff8a3d", towerIce: "#8fdcff" };

function turret(c, x, y, color, t) {
  circle(c, x + 6, y + 8, 40, "rgba(0,0,0,.45)");
  circle(c, x, y, 40, "#57505c");
  for (let i = 0; i < 10; i++) circle(c, x + Math.cos(i * TAU / 10) * 35, y + Math.sin(i * TAU / 10) * 35, 7, "#726a78");
  circle(c, x, y, 26, "#322c38");
  if (color) {
    const bob = Math.sin(t * 3) * 3;
    glow(c, x, y - 20 + bob, 34, color + "aa");
    poly(c, [x, y - 38 + bob, x + 12, y - 20 + bob, x, y - 2 + bob, x - 12, y - 20 + bob], color);
    poly(c, [x, y - 38 + bob, x + 4, y - 20 + bob, x, y - 2 + bob], "rgba(255,255,255,.55)");
  } else drawFlame(c, x, y + 8, 9, t);
}

export function drawCastle(c, t, towerId, moatLevel) {
  if (moatLevel) {
    glow(c, 168, 270, 120, "rgba(255,100,20,.35)");
    c.fillStyle = "#e2521a"; c.fillRect(146, 0, 20, 540);
    for (let i = 0; i < 16; i++) circle(c, 156 + Math.sin(t * 2 + i) * 5, i * 36 + (t * 14) % 36, 3, "#ffd166");
  }
  const stone = c.createLinearGradient(0, 0, 150, 0);
  stone.addColorStop(0, "#26212c"); stone.addColorStop(1, "#4d4553");
  c.fillStyle = stone; c.fillRect(0, 0, 148, 540);
  for (let y = 0; y < 540; y += 36) {
    line(c, 0, y, 130, y, 1.5, "#1a161f");
    line(c, (y / 36) % 2 ? 40 : 74, y, (y / 36) % 2 ? 40 : 74, y + 36, 1.5, "#1a161f");
    c.fillStyle = "#6b6271"; c.fillRect(134, y + 6, 18, 22);
  }
  turret(c, 70, 80, null, t);
  turret(c, TOWER.x, TOWER.y, ELEMENT_COLORS[towerId], t);
}

export function drawArcher(c, angle, drawing, bowId) {
  const { x, y } = BOW;
  const color = ELEMENT_COLORS[bowId];
  circle(c, x - 8, y + 6, 30, "rgba(0,0,0,.4)");
  c.save(); c.translate(x, y); c.rotate(angle);
  glow(c, 14, 0, 46, color + "55");
  c.fillStyle = "#7f1d2d"; c.beginPath(); c.ellipse(-18, 0, 14, 20, 0, 0, TAU); c.fill();
  circle(c, -14, 0, 10, "#8f2233");
  c.strokeStyle = "#6b4226"; c.lineWidth = 7; c.beginPath(); c.arc(-14, 0, 40, -1.2, 1.2); c.stroke();
  c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath(); c.arc(-14, 0, 44, -1.15, 1.15); c.stroke();
  const pull = drawing ? -10 : 0;
  c.strokeStyle = "#eee"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -37); c.lineTo(pull, 0); c.lineTo(0, 37); c.stroke();
  line(c, pull, 0, pull + 46, 0, 3, "#f3e0b5");
  poly(c, [pull + 54, 0, pull + 42, -5, pull + 42, 5], color);
  c.restore();
}

export function drawArrow(c, a) {
  const d = Math.hypot(a.vx, a.vy), ux = a.vx / d, uy = a.vy / d;
  const color = ELEMENT_COLORS[a.element] || "#ffd166";
  line(c, a.x - ux * 46, a.y - uy * 46, a.x - ux * 26, a.y - uy * 26, 5, color + "55");
  line(c, a.x - ux * 26, a.y - uy * 26, a.x, a.y, 2.5, "#f7e3b0");
  poly(c, [a.x + ux * 7, a.y + uy * 7, a.x - uy * 4, a.y + ux * 4, a.x + uy * 4, a.y - ux * 4], color);
}

export function drawTroops(c, battle) {
  for (const [id, troop] of Object.entries(TROOPS)) {
    const attacking = battle && (battle.troopCooldowns[id] || 0) > troop.interval - 0.16;
    const x = troop.x + (attacking ? 9 : 0), y = troop.y;
    c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(x + 3, y + 16, 18, 8, 0, 0, TAU); c.fill();
    c.fillStyle = troop.color; c.beginPath(); c.ellipse(x, y, 11, 17, 0, 0, TAU); c.fill();
    circle(c, x + 2, y, 9, "#8b93a5");
    if (id === "spearman") {
      const tip = x + (attacking ? 62 : 32);
      line(c, x - 12, y + 12, tip, y + 12, 3, "#b5835a");
      poly(c, [tip, y + 7, tip + 14, y + 12, tip, y + 17], "#e8edf5");
    } else if (id === "swordsman") {
      line(c, x + 6, y + 12, x + (attacking ? 38 : 24), y + (attacking ? -10 : 18), 5, "#e8edf5");
    } else {
      c.fillStyle = "#6b7488"; c.fillRect(x + 11, y - 20, 9, 40);
      circle(c, x + 15, y, 4, "#d9a441");
    }
  }
}

function skull(c, x, y, r, bone, eye) {
  circle(c, x, y, r, bone);
  c.fillStyle = bone; c.fillRect(x - r * 0.55, y + r * 0.5, r * 1.1, r * 0.6);
  circle(c, x - r * 0.42, y + r * 0.05, r * 0.27, eye);
  circle(c, x + r * 0.2, y + r * 0.05, r * 0.27, eye);
  for (let i = -1; i <= 1; i++) line(c, x + i * r * 0.28, y + r * 0.72, x + i * r * 0.28, y + r * 1.05, 1.2, "#2b1b16");
}

export function drawEnemy(c, e, frozen) {
  const { x, y, r, type } = e;
  const swing = Math.sin(e.phase) * r * 0.35;
  const white = e.flash > 0;
  const paint = (color) => (white ? "#fff" : frozen || e.slow > 0 ? "#9fdcff" : color);
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath();
  c.ellipse(x, type === "wraith" ? y + r + 16 : y + r + 2, r * 0.9, r * 0.22, 0, 0, TAU); c.fill();
  if (type === "skeleton") {
    const bone = paint("#e9dfc6");
    line(c, x, y + 4, x - swing, y + r, 4, bone); line(c, x, y + 4, x + swing, y + r, 4, bone);
    line(c, x, y - 10, x, y + 6, 4, bone);
    for (let i = 0; i < 3; i++) line(c, x - 8, y - 8 + i * 5, x + 8, y - 8 + i * 5, 2.5, bone);
    line(c, x, y - 6, x - 18, y + swing * 0.3, 3.5, bone);
    line(c, x - 18, y + swing * 0.3, x - 26, y - 14, 4, paint("#9aa1ad"));
    skull(c, x, y - 21, 10, bone, "#ff5a2a");
  } else if (type === "imp") {
    const skin = paint("#d9362b");
    line(c, x, y + 6, x - swing, y + r, 5, skin); line(c, x, y + 6, x + swing, y + r, 5, skin);
    line(c, x + 8, y + 6, x + 24, y - 4 + swing * 0.4, 2.5, skin);
    circle(c, x, y + 2, 11, skin); circle(c, x - 3, y - 11, 10, skin);
    poly(c, [x - 12, y - 16, x - 13, y - 29, x - 5, y - 19], paint("#3a1410"));
    poly(c, [x + 2, y - 19, x + 10, y - 28, x + 8, y - 15], paint("#3a1410"));
    circle(c, x - 8, y - 12, 2.5, "#ffe66d"); circle(c, x, y - 12, 2.5, "#ffe66d");
  } else if (type === "wraith") {
    const cloth = paint("rgba(110,70,170,.92)");
    glow(c, x, y, r * 2, "rgba(150,90,255,.35)");
    poly(c, [x - 15, y - 14, x + 12, y - 16, x + 30, y + 18 + swing, x + 12, y + 12, x + 8, y + 28 - swing,
      x - 4, y + 14, x - 14, y + 24 + swing * 0.5], cloth);
    circle(c, x - 3, y - 14, 13, cloth);
    circle(c, x - 8, y - 14, 3, "#8ffcff"); circle(c, x + 1, y - 14, 3, "#8ffcff");
  } else {
    const boss = type === "boss";
    const skin = paint(boss ? "#8e1f2f" : "#5d7a3a");
    const dark = paint(boss ? "#4d0e1b" : "#34461f");
    if (boss) {
      glow(c, x, y - 10, r * 1.9, "rgba(255,60,20,.4)");
      poly(c, [x + 10, y - 28, x + 68, y - 68 + swing, x + 56, y - 26, x + 74, y - 8, x + 24, y], dark);
    }
    line(c, x - r * 0.3, y + r * 0.3, x - r * 0.35 - swing * 0.5, y + r, r * 0.34, dark);
    line(c, x + r * 0.3, y + r * 0.3, x + r * 0.35 + swing * 0.5, y + r, r * 0.34, dark);
    c.fillStyle = skin; c.beginPath(); c.ellipse(x, y - r * 0.1, r * 0.72, r * 0.7, 0, 0, TAU); c.fill();
    circle(c, x - r * 0.15, y - r * 0.85, r * 0.42, skin);
    line(c, x - r * 0.55, y - r * 0.2, x - r * 0.95, y + r * 0.3 + swing * 0.4, r * 0.28, skin);
    line(c, x - r * 0.95, y + r * 0.3 + swing * 0.4, x - r * 1.15, y - r * 0.45, r * 0.16, paint("#6e4a2d"));
    circle(c, x - r * 1.16, y - r * 0.5, r * 0.22, paint("#8c8f99"));
    circle(c, x - r * 0.32, y - r * 0.9, r * 0.08, "#ffe66d"); circle(c, x, y - r * 0.9, r * 0.08, "#ffe66d");
    if (boss) {
      poly(c, [x - 30, y - 62, x - 48, y - 96, x - 16, y - 72], "#f1dfc0");
      poly(c, [x + 2, y - 72, x + 28, y - 96, x + 14, y - 62], "#f1dfc0");
    }
  }
  if (e.hp < e.maxHp) {
    const w = r * 1.8, top = y - r - (type === "boss" ? 42 : 16);
    c.fillStyle = "#12080a"; c.fillRect(x - w / 2, top, w, 5);
    c.fillStyle = e.hp / e.maxHp > 0.4 ? "#4ade80" : "#f87171";
    c.fillRect(x - w / 2, top, w * Math.max(0, e.hp / e.maxHp), 5);
  }
}

export function createEffects() {
  let parts = [], texts = [], bolts = [], shake = 0, ice = 0;
  const burst = (x, y, color, n, speed) => {
    for (let i = 0; i < n && parts.length < 350; i++) {
      const a = Math.random() * TAU, v = Math.random() * speed;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: 0.4 + Math.random() * 0.4, color, r: 1.5 + Math.random() * 3 });
    }
  };
  const text = (x, y, value, color, size = 14) => texts.push({ x, y, value, color, size, life: 0.8 });
  return {
    reset() { parts = []; texts = []; bolts = []; shake = 0; ice = 0; },
    consume(events) {
      for (const e of events.splice(0)) {
        if (e.kind === "blood") burst(e.x, e.y + 12, "#c81e2e", 5, 110);
        else if (e.kind === "crit") { burst(e.x, e.y + 12, "#ffd166", 9, 160); text(e.x, e.y, e.damage + "!", "#ffd166", 20); }
        else if (e.kind === "fatal") { burst(e.x, e.y + 12, "#c084fc", 16, 200); text(e.x, e.y, "FATAL", "#d8b4fe", 22); }
        else if (e.kind === "death") { burst(e.x, e.y, e.type === "skeleton" ? "#e9dfc6" : "#ff7a2f", e.type === "boss" ? 70 : 14, e.type === "boss" ? 300 : 170); text(e.x, e.y - 30, "+" + e.gold, "#ffe08a"); if (e.type === "boss") shake = 0.6; }
        else if (e.kind === "fire") { burst(e.x, e.y, "#ff6a1f", 80, 330); burst(e.x, e.y, "#ffd166", 40, 220); shake = 0.35; }
        else if (e.kind === "ice") ice = 0.7;
        else if (e.kind === "bolt") { bolts.push({ x1: e.x + 30, y1: 0, x2: e.x, y2: e.y, life: 0.25, color: "#dbeafe" }); burst(e.x, e.y, "#93c5fd", 14, 180); }
        else if (e.kind === "towerShot") bolts.push({ x1: e.x1, y1: e.y1, x2: e.x, y2: e.y, life: 0.18, color: ELEMENT_COLORS[e.element] });
        else if (e.kind === "splash") burst(e.x, e.y, "#ff8a3d", 14, 150);
        else if (e.kind === "wall") { burst(e.x, e.y, "#a8a29e", 8, 120); shake = Math.max(shake, 0.12); }
      }
    },
    shakeOffset() { return shake > 0 ? (Math.random() - 0.5) * shake * 18 : 0; },
    draw(c, dt, width) {
      shake = Math.max(0, shake - dt);
      for (const b of bolts) {
        b.life -= dt;
        c.strokeStyle = b.color; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x1, b.y1);
        for (let i = 1; i < 6; i++) c.lineTo(b.x1 + (b.x2 - b.x1) * i / 6 + (Math.random() - 0.5) * 26, b.y1 + (b.y2 - b.y1) * i / 6);
        c.lineTo(b.x2, b.y2); c.stroke();
      }
      for (const p of parts) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
        c.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5)); circle(c, p.x, p.y, p.r, p.color);
      }
      c.textAlign = "center";
      for (const t of texts) {
        t.life -= dt; t.y -= 34 * dt;
        c.globalAlpha = Math.max(0, Math.min(1, t.life * 2)); c.fillStyle = t.color;
        c.font = `bold ${t.size}px system-ui, sans-serif`; c.fillText(t.value, t.x, t.y);
      }
      c.globalAlpha = 1;
      if (ice > 0) { ice -= dt; c.fillStyle = `rgba(150,220,255,${Math.max(0, ice) * 0.5})`; c.fillRect(0, 0, width, 540); }
      parts = parts.filter((p) => p.life > 0); texts = texts.filter((t) => t.life > 0); bolts = bolts.filter((b) => b.life > 0);
    }
  };
}
