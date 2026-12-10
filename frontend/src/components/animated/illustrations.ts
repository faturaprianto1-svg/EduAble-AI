import { drawConcepts } from "./conceptIllustration";
import { classArtists } from "./classIllustrations";
import type { Topic, Lesson } from "./lessons";
// All artwork is drawn in a 720 × 430 landscape. The audio clock supplies progress (0..1).
const TAU = 2 * Math.PI;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

function ellipse(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  rotation = 0,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rotation, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function path(
  c: CanvasRenderingContext2D,
  commands: string,
  color: string | null,
  edge?: string,
  width = 2,
) {
  const p = new Path2D(commands);
  if (color) {
    c.fillStyle = color;
    c.fill(p);
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function line(
  c: CanvasRenderingContext2D,
  points: number[][],
  color: string,
  width = 2,
) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.stroke();
}
function cloud(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalAlpha *= alpha;
  path(
    c,
    "M-56 6 Q-69 -7 -53 -15 Q-43 -22 -33 -16 Q-24 -42 -3 -35 Q16 -49 32 -28 Q53 -29 57 -11 Q77 -7 64 7 Q52 16 24 13 L-36 15 Q-52 15 -56 6Z",
    color,
  );
  c.restore();
}
function tree(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  path(c, "M-3 0 L-2 -52 L2 -52 L4 0Z", "#5e4d3a");
  path(
    c,
    "M0 -80 Q-26 -48 -22 -36 Q-30 -18 -12 -17 Q0 -11 13 -20 Q28 -17 19 -38 Q26 -47 0 -80Z",
    "#3a6652",
  );
  path(c, "M0 -69 Q2 -44 11 -25 Q4 -23 -1 -22Z", "#567959");
  c.restore();
}
function droplet(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  path(c, "M0 -8 C-1 -6 -6 0 -6 4 C-6 12 6 12 6 4 C6 1 2 -5 0 -8Z", color);
  c.restore();
}
function water(c: CanvasRenderingContext2D, step: number, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, 345);
  sky.addColorStop(0, "#a7d7d4");
  sky.addColorStop(0.75, "#daece0");
  sky.addColorStop(1, "#f3e7cc");
  c.fillStyle = sky;
  c.fillRect(0, 0, 720, 430);
  // The same landscape remains in view as water changes state and returns to the sea.
  const sunX = 122,
    sunY = 92;
  ellipse(c, sunX, sunY, 58, 58, "rgba(255,245,197,.43)");
  ellipse(c, sunX, sunY, 43, 43, "#ffce76");
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      r = 52,
      length = step === 0 ? 6 + 3 * Math.sin(t * TAU + i) : 6;
    line(
      c,
      [
        [sunX + Math.cos(a) * r, sunY + Math.sin(a) * r],
        [sunX + Math.cos(a) * (r + length), sunY + Math.sin(a) * (r + length)],
      ],
      "#cd974a",
      2,
    );
  }
  cloud(c, 42, 88, 0.56, "#f8f5dc", 0.83);
  cloud(c, 663, 60, 0.68, "#f4f3df", 0.74);
  path(
    c,
    "M0 227 Q74 156 154 207 Q239 129 338 202 Q421 165 511 203 Q613 151 720 185 L720 284 L0 284Z",
    "#adc3a6",
  );
  path(
    c,
    "M224 277 Q288 220 349 226 Q409 188 459 194 L550 111 Q558 105 565 111 L662 200 Q684 186 720 193 L720 295Z",
    "#7fa490",
  );
  path(
    c,
    "M489 170 L550 111 Q558 105 565 111 L595 139 L572 132 L561 140 L550 126 L539 142 L529 140Z",
    "#e5ebcf",
  );
  path(
    c,
    "M0 255 Q59 219 119 226 Q166 217 197 235 Q252 236 270 259 Q328 254 359 257 Q407 239 443 225 Q519 185 591 220 Q660 194 720 208 L720 318 L0 318Z",
    "#719a78",
  );
  const sea = c.createLinearGradient(0, 253, 0, 430);
  sea.addColorStop(0, "#76b9b4");
  sea.addColorStop(0.72, "#4c98a2");
  sea.addColorStop(1, "#357d90");
  c.fillStyle = sea;
  c.fillRect(0, 260, 720, 170);
  path(
    c,
    "M720 220 Q667 208 620 227 Q562 215 529 238 Q482 227 441 246 Q406 246 390 257 Q372 263 350 266 Q415 282 448 280 Q501 301 524 316 Q623 335 720 353Z",
    "#9fba7b",
  );
  path(
    c,
    "M345 267 Q396 281 447 282 Q491 294 520 314 Q605 332 720 350 L720 362 Q606 345 516 322 Q476 295 437 292 Q385 285 336 270Z",
    "#e7d8a7",
  );
  const river =
    "M559 219 Q577 229 553 236 Q529 241 548 248 Q576 255 546 264 Q503 272 478 276 Q456 280 441 283";
  path(c, river, null, "#bbd9c9", 5);
  path(
    c,
    "M555 249 Q581 254 549 264 Q516 273 484 276 Q455 282 442 284",
    null,
    "#71acaa",
    3,
  );
  [
    [600, 248, 0.55],
    [628, 252, 0.46],
    [649, 243, 0.6],
    [681, 250, 0.45],
    [434, 256, 0.27],
    [473, 244, 0.24],
  ].forEach(([x, y, size]) => tree(c, x, y, size));
  for (let i = 0; i < 41; i++) {
    const x = (i * 103 + 14) % 735,
      y = 282 + ((i * 37) % 144);
    if (x > 340 && y < 352 && x > (y - 240) * 6) continue;
    const stretch = 10 + ((i * 13) % 50),
      shift = step === 0 ? Math.sin(t * TAU + i) * 1.8 : 0;
    path(
      c,
      `M${x + shift} ${y} q${stretch * 0.4} 2 ${stretch} -1`,
      null,
      i % 3 ? "#a2ccbf" : "#c4d8bc",
      1.6,
    );
  }
  // Sunlight on the sea.
  for (let i = 0; i < 8; i++) {
    const x = 105 + Math.sin(i * 18) * 18,
      y = 275 + i * 7;
    line(
      c,
      [
        [x - 14 - i * 1.4, y],
        [x + 12 + i * 1.4, y],
      ],
      "rgba(255,223,153,.79)",
      2,
    );
  }
  const overview = step === 4;
  if (step === 0 || step === 1 || overview) {
    const amount = step === 0 ? 0.58 : 1;
    for (let i = 0; i < 4; i++) {
      const x = 143 + i * 28;
      const lift = (step === 0 ? 35 : 65) * amount;
      const y = 278 - (i % 2) * 8,
        endY = y - lift * 1.9;
      c.save();
      c.globalAlpha = 0.7;
      c.setLineDash([5, 8]);
      c.lineDashOffset = -t * 25;
      path(
        c,
        `M${x} ${y} C${x - 16} ${y - 25}, ${x + 20} ${endY + 30}, ${x + 4} ${endY}`,
        null,
        "#337f89",
        2.5,
      );
      c.setLineDash([]);
      line(
        c,
        [
          [x - 1, endY + 8],
          [x + 4, endY],
          [x + 10, endY + 7],
        ],
        "#337f89",
        2,
      );
      c.restore();
    }
  }
  const cx = step === 1 ? 302 + 80 * ease(t) : 414;
  const sz = step === 1 ? 0.65 + 0.55 * ease(t) : step === 0 ? 0.75 : 1.2;
  cloud(c, cx + 5, 101, sz, "#86b3b0", 0.78);
  cloud(
    c,
    cx,
    95,
    sz,
    step === 2 ? "#d4e3d9" : "#f6f5e3",
    step === 0 ? 0.75 : 1,
  );
  if (step === 1) {
    for (let i = 0; i < 6; i++) {
      const k = (t + i / 6) % 1;
      ellipse(
        c,
        cx - 80 + 65 * k,
        139 + Math.sin(i * 4) * 13 - 28 * k,
        3 + 2 * k,
        3 + 2 * k,
        "#62a3ae",
      );
    }
  }
  if (step === 2 || overview) {
    const x = overview ? 439 : 417;
    for (let i = 0; i < 22; i++) {
      const k = (t * 2 + i * 0.127) % 1;
      const y = 126 + k * (77 + (35 * (i % 3)) / 2),
        dx = ((i * 27) % 137) - 61;
      droplet(c, x + dx - 8 * k, y, 0.4 + (i % 3) * 0.08, "#387f99");
    }
  }
  if (step === 3 || overview) {
    c.save();
    c.strokeStyle = "#2d7583";
    c.lineWidth = 3;
    c.setLineDash([5, 9]);
    c.lineDashOffset = -t * 36;
    c.stroke(new Path2D(river));
    c.restore();
    line(
      c,
      [
        [453, 276],
        [441, 283],
        [455, 285],
      ],
      "#316e78",
      3,
    );
  }
  path(
    c,
    "M0 400 Q62 364 108 390 Q152 379 183 404 Q211 402 237 430 L0 430Z",
    "#406f63",
  );
  path(c, "M0 409 Q48 382 79 399 Q130 395 162 430 L0 430Z", "#638669");
  tree(c, 36, 410, 0.8);
  tree(c, 71, 409, 0.54);
}

function cakeSlice(
  c: CanvasRenderingContext2D,
  index: number,
  offset: number,
  divide: number,
) {
  const radius = 113,
    gap = divide * 0.024,
    a = -Math.PI / 2 + (index * Math.PI) / 2;
  const mid = a + Math.PI / 4,
    dx = Math.cos(mid) * offset,
    dy = Math.sin(mid) * offset;
  c.save();
  c.translate(dx, dy);
  function wedge(r: number, fill: string) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, a + gap, a + Math.PI / 2 - gap);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  wedge(radius, "#a6623d");
  wedge(radius - 6, "#e4a464");
  wedge(radius - 13, "#f7cc89");
  c.save();
  c.clip();
  for (let i = 0; i < 48; i++) {
    const angle = (i * 0.61803 + index * 0.12) * TAU;
    const r = 13 + ((i * 37) % 86),
      x = Math.cos(angle) * r,
      y = Math.sin(angle) * r;
    ellipse(c, x, y, 2.7, 1.5, i % 3 ? "#ebad6b" : "#fff1c6", angle);
  }
  c.restore();
  const bx = 62 * Math.cos(mid),
    by = 62 * Math.sin(mid);
  for (const [u, v] of [
    [-9, 2],
    [6, -5],
    [6, 10],
  ]) {
    ellipse(c, bx + u + 1, by + v + 2, 7, 7, "#b97d61");
    ellipse(c, bx + u, by + v, 7, 7, "#704968");
    ellipse(c, bx + u - 2, by + v - 2, 2, 1.6, "#cba1bb");
  }
  ellipse(c, bx - 1, by - 13, 9, 3.6, "#688555", -0.65 + index * 0.3);
  c.restore();
}
function fraction(c: CanvasRenderingContext2D, step: number, t: number) {
  c.fillStyle = "#d5e4d9";
  c.fillRect(0, 0, 720, 430);
  for (let i = 0; i < 28; i++) {
    const y = (i * 47) % 430,
      x = (i * 97) % 720;
    path(c, `M${x} ${y} q32 -3 60 0`, null, "#c3d6c8", 1.3);
  }
  // Woven napkin and plate from above.
  c.save();
  c.translate(241, 213);
  c.rotate(-0.13);
  c.fillStyle = "#ac7790";
  c.fillRect(-162, -156, 324, 312);
  for (let i = -153; i < 157; i += 22) {
    c.fillStyle = "rgba(252,228,224,.36)";
    c.fillRect(i, -156, 6, 312);
    c.fillRect(-162, i, 324, 6);
  }
  for (let x = -156; x < 162; x += 7)
    line(
      c,
      [
        [x, 156],
        [x - 1, 162],
      ],
      "#ad8394",
      2,
    );
  c.restore();
  const cx = 240,
    cy = 210;
  ellipse(c, cx + 3, cy + 10, 146, 145, "#a1b1a5");
  ellipse(c, cx, cy, 147, 147, "#fbf5e4");
  ellipse(c, cx, cy, 134, 134, "#c6d2bb");
  ellipse(c, cx, cy, 131, 131, "#f3eedb");
  c.save();
  c.translate(cx, cy);
  const divide = step === 0 ? 0 : step === 1 ? ease(t) : 1;
  const removed = step < 2 ? 0 : step === 2 ? ease(t) : 1;
  if (step === 0) {
    const zoom = 0.92 + 0.08 * ease(t);
    c.scale(zoom, zoom);
  }
  for (const i of [1, 2, 3, 0])
    cakeSlice(c, i, (i === 0 ? removed * 38 : 0) + divide * 2, divide);
  if (step >= 1) {
    c.strokeStyle = "rgba(119,79,63,.7)";
    c.lineWidth = 2;
    const r = step === 1 ? 113 * ease(t) : 113;
    line(
      c,
      [
        [-r, 0],
        [r, 0],
      ],
      "rgba(119,79,63,.68)",
      1.5,
    );
    line(
      c,
      [
        [0, -r],
        [0, r],
      ],
      "rgba(119,79,63,.68)",
      1.5,
    );
  }
  c.restore();
  c.save();
  c.translate(538, 213);
  c.rotate(0.045);
  c.fillStyle = "#b9cbbd";
  c.fillRect(-94, -116, 194, 238);
  c.fillStyle = "#fff8e6";
  c.fillRect(-98, -122, 194, 238);
  for (let y = -95; y < 113; y += 23)
    line(
      c,
      [
        [-98, y],
        [96, y],
      ],
      "#e5dfc9",
      1,
    );
  c.fillStyle = "#746356";
  c.textAlign = "center";
  c.font = '600 16px "Atkinson Hyperlegible Next Variable",sans-serif';
  if (step === 0 || step === 1) {
    c.fillText(step === 0 ? "Satu kue utuh" : "Bagian sama besar", 0, -63);
    c.fillStyle = "#513953";
    c.font = '700 76px "Bricolage Grotesque",sans-serif';
    c.fillText(step === 0 ? "1" : "4", 0, 23);
    c.font = '500 18px "Atkinson Hyperlegible Next Variable",sans-serif';
    c.fillText(step === 0 ? "utuh" : "bagian", 0, 55);
  } else {
    const up = step === 3,
      down = step === 4;
    if (up || down) {
      c.fillStyle = up ? "#f0d3a3" : "#d2e4d7";
      c.globalAlpha = 0.42 + 0.58 * ease(t);
      c.beginPath();
      c.roundRect(-34, up ? -85 : 0, 68, 68, 11);
      c.fill();
      c.globalAlpha = 1;
    }
    c.font = '700 67px "Bricolage Grotesque",sans-serif';
    c.fillStyle = "#593d5b";
    c.fillText("1", 0, -27);
    c.fillText("4", 0, 56);
    line(
      c,
      [
        [-37, -11],
        [37, -11],
      ],
      "#765b72",
      4,
    );
    c.font = '600 17px "Atkinson Hyperlegible Next Variable",sans-serif';
    c.fillText(up ? "Pembilang" : down ? "Penyebut" : "Seperempat", 0, 93);
  }
  c.restore();
  // A pencil establishes scale and reinforces the workbook setting.
  c.save();
  c.translate(664, 274);
  c.rotate(0.35);
  path(c, "M-6 -80 L6 -80 L6 51 L0 70 L-6 51Z", "#d7954e");
  path(c, "M-2 -80 L3 -80 L3 51 L-2 51Z", "#edba73");
  path(c, "M-6 51 L6 51 L0 70Z", "#ead2a0");
  path(c, "M-2 64 L2 64 L0 70Z", "#594c4f");
  c.restore();
}

export function paintLessonLogical720x430(
  c: CanvasRenderingContext2D,
  topic: Topic | null,
  step: number,
  time: number,
  lesson: Lesson,
) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  const t = clamp(time);
  if (topic === null) drawConcepts(c, lesson, step, t);
  else if (topic === "air") water(c, step, t);
  else if (topic === "pecahan") fraction(c, step, t);
  else classArtists[topic](c, step, t);
  c.restore();
}

export function drawScene(
  canvas: HTMLCanvasElement,
  topic: Topic | null,
  step: number,
  time: number,
  lesson: Lesson,
) {
  const w = canvas.clientWidth || 720,
    h = canvas.clientHeight || 430;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const rw = Math.max(1, Math.round(w * ratio)),
    rh = Math.max(1, Math.round(h * ratio));
  if (canvas.width !== rw || canvas.height !== rh) {
    canvas.width = rw;
    canvas.height = rh;
  }
  const c = canvas.getContext("2d");
  if (!c) return;
  c.setTransform(rw / 720, 0, 0, rh / 430, 0, 0);
  paintLessonLogical720x430(c, topic, step, time, lesson);
}
