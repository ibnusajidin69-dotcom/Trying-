// Semua gambar dibuat dengan kode (vektor), jadi tajam di layar beresolusi tinggi.
import { TROOPS } from "../combat/troops.js";
import { BOW } from "./battle.js";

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

// Latar belakang digambar sekali ke canvas terpisah.
export function makeBackground(width, scale) {
  const cv = document.createElement("canvas");
  cv.width = Math.round(width * scale); cv.height = Math.round(540 * scale);
  const c = cv.getContext("2d");
  c.scale(scale, scale);
  const rnd = seeded(7);
  const sky = c.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, "#0d0716"); sky.addColorStop(0.55, "#3b0f24"); sky.addColorStop(1, "#c4451c");
  c.fillStyle = sky; c.fillRect(0, 0, width, 540);
  for (let i = 0; i < 90; i++) circle(c, rnd() * width, rnd() * 220, rnd() * 1.3, "rgba(255,235,210,.6)");
  glow(c, width * 0.72, 120, 130, "rgba(255,90,40,.55)");
  circle(c, width * 0.72, 120, 46, "#ffb36b");
  circle(c, width * 0.72 + 16, 108, 40, "#5a1426");
  for (const [base, amp, color] of [[300, 90, "#2a0d22"], [335, 70, "#1d0a18"], [365, 45, "#13070f"]]) {
    const pts = [0, 540, 0, base];
    for (let x = 0; x <= width + 60; x += 60) pts.push(x, base - rnd() * amp);
    pts.push(width, 540);
    poly(c, pts, color);
  }
  const ground = c.createLinearGradient(0, 350, 0, 540);
  ground.addColorStop(0, "#38180f"); ground.addColorStop(1, "#0e0705");
  c.fillStyle = ground; c.fillRect(0, 355, width, 185);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * width, y = 362 + rnd() * 175;
    c.fillStyle = rnd() > 0.5 ? "#4a2316" : "#1b0c08";
    c.beginPath(); c.ellipse(x, y, 2 + rnd() * 9, 1 + rnd() * 3, 0, 0, TAU); c.fill();
  }
  for (let i = 0; i < 9; i++) {
    let x = 200 + rnd() * (width - 200), y = 370 + rnd() * 150;
    for (let j = 0; j < 4; j++) {
      const nx = x + 14 + rnd() * 20, ny = y + rnd() * 14 - 7;
      line(c, x, y, nx, ny, 2, "#ff6a1f"); x = nx; y = ny;
    }
  }
  return cv;
}

function drawFlame(c, x, y, s, t) {
  glow(c, x, y - s, s * 4, "rgba(255,130,30,.4)");
  const f = Math.sin(t * 11 + x) * s * 0.2;
  poly(c, [x - s, y, x - s * 0.5, y - s * 1.3, x + f, y - s * 2.6, x + s * 0.55, y - s * 1.2, x + s, y], "#ff6a1f");
  poly(c, [x - s * 0.5, y, x + f * 0.5, y - s * 1.5, x + s * 0.5, y], "#ffd166");
}

export function drawCastle(c, t, towerLevel, moatLevel) {
  const stone = c.createLinearGradient(20, 0, 160, 0);
  stone.addColorStop(0, "#2b2733"); stone.addColorStop(1, "#59505e");
  c.fillStyle = stone; c.fillRect(0, 262, 152, 210);
  for (let row = 0; row < 9; row++) {
    line(c, 0, 284 + row * 22, 152, 284 + row * 22, 1.5, "#1c1822");
    for (let x = (row % 2) * 19; x < 150; x += 38) line(c, x, 262 + row * 22, x, 284 + row * 22, 1.5, "#1c1822");
  }
  for (let x = 4; x < 150; x += 34) { c.fillStyle = "#645a69"; c.fillRect(x, 246, 22, 18); }
  c.fillStyle = "#3a3442"; c.fillRect(8, 150, 58, 112);
  poly(c, [2, 152, 37, 96, 72, 152], "#7a1f2b");
  glow(c, 37, 188, 30, towerLevel ? "rgba(90,220,255,.8)" : "rgba(255,170,60,.45)");
  c.fillStyle = towerLevel ? "#8ff0ff" : "#ffb347"; c.fillRect(30, 176, 14, 28);
  drawFlame(c, 142, 246, 7, t);
  drawFlame(c, 78, 246, 6, t + 2);
  if (moatLevel) {
    glow(c, 190, 500, 90, "rgba(255,100,20,.5)");
    c.fillStyle = "#e2521a"; c.beginPath();
    c.moveTo(152, 354); c.quadraticCurveTo(215, 440, 172, 540); c.lineTo(152, 540); c.fill();
    for (let i = 0; i < 6; i++) circle(c, 162 + (i % 3) * 11, 380 + i * 27 + Math.sin(t * 3 + i) * 4, 3, "#ffd166");
  }
}

export function drawArcher(c, angle, drawing) {
  const { x, y } = BOW;
  line(c, x - 22, y + 24, x - 26, y + 46, 7, "#2a1d18");
  line(c, x - 14, y + 24, x - 8, y + 46, 7, "#2a1d18");
  poly(c, [x - 34, y + 30, x - 24, y - 10, x - 8, y - 8, x - 8, y + 28], "#7f1d2d");
  circle(c, x - 17, y - 18, 10, "#e8b98e");
  poly(c, [x - 30, y - 12, x - 22, y - 34, x - 4, y - 24, x - 9, y - 20, x - 20, y - 24], "#8f2233");
  c.save(); c.translate(x, y); c.rotate(angle);
  c.strokeStyle = "#d9a441"; c.lineWidth = 4; c.beginPath(); c.arc(-8, 0, 26, -1.25, 1.25); c.stroke();
  const pull = drawing ? -16 : 0;
  c.strokeStyle = "#eee"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -25); c.lineTo(pull, 0); c.lineTo(0, 25); c.stroke();
  line(c, pull, 0, pull + 34, 0, 2.5, "#f3e0b5");
  line(c, -16, 4, 14, 2, 5, "#e8b98e");
  c.restore();
}

export function drawArrow(c, a) {
  const d = Math.hypot(a.vx, a.vy), ux = a.vx / d, uy = a.vy / d;
  line(c, a.x - ux * 46, a.y - uy * 46, a.x - ux * 26, a.y - uy * 26, 5, "rgba(255,150,40,.35)");
  line(c, a.x - ux * 26, a.y - uy * 26, a.x, a.y, 2.5, "#f7e3b0");
  poly(c, [a.x + ux * 7, a.y + uy * 7, a.x - uy * 4, a.y + ux * 4, a.x + uy * 4, a.y - ux * 4], "#ffd166");
}

export function drawTroops(c, battle) {
  for (const [id, troop] of Object.entries(TROOPS)) {
    const attacking = battle && (battle.troopCooldowns[id] || 0) > troop.interval - 0.16;
    const x = troop.x + (attacking ? 9 : 0);
    const y = { swordsman: 448, spearman: 418, shieldbearer: 390 }[id];
    c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(x, y + 2, 18, 5, 0, 0, TAU); c.fill();
    line(c, x - 6, y - 18, x - 9, y, 6, "#26222b"); line(c, x + 5, y - 18, x + 9, y, 6, "#26222b");
    poly(c, [x - 12, y - 16, x - 9, y - 42, x + 9, y - 42, x + 12, y - 16], troop.color);
    circle(c, x, y - 50, 9, "#e8b98e");
    poly(c, [x - 11, y - 50, x - 9, y - 61, x, y - 66, x + 9, y - 61, x + 11, y - 50, x, y - 55], "#8b93a5");
    if (id === "spearman") {
      line(c, x - 14, y - 28, x + (attacking ? 62 : 30), y - 34, 3, "#b5835a");
      const tip = x + (attacking ? 62 : 30);
      poly(c, [tip, y - 39, tip + 14, y - 34, tip, y - 29], "#e8edf5");
    } else if (id === "swordsman") {
      line(c, x + 9, y - 32, x + (attacking ? 38 : 17), y - (attacking ? 20 : 66), 5, "#e8edf5");
      line(c, x + 7, y - 36, x + 15, y - 28, 4, "#d9a441");
    } else {
      poly(c, [x + 8, y - 48, x + 24, y - 44, x + 22, y - 16, x + 16, y - 6, x + 8, y - 18], "#6b7488");
      circle(c, x + 16, y - 30, 4, "#d9a441");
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
  const paint = (color) => (white ? "#fff" : frozen ? "#9fdcff" : color);
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath();
  c.ellipse(x, type === "wraith" ? 440 : y + r + 2, r * 0.9, r * 0.22, 0, 0, TAU); c.fill();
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
        else if (e.kind === "towerShot") bolts.push({ x1: 37, y1: 190, x2: e.x, y2: e.y, life: 0.18, color: "#8ff0ff" });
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
