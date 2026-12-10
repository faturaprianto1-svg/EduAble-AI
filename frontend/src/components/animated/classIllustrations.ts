import type { Topic } from "./lessons";

type Ctx = CanvasRenderingContext2D;
type Artist = (c: Ctx, step: number, t: number) => void;
const ink = "#253e43";
const jade = "#237969";
const clay = "#bd542f";
const honey = "#e6ac44";

const limit = (v: number) => Math.max(0, Math.min(1, v));
function dot(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}
function stroke(
  c: Ctx,
  x: number,
  y: number,
  xx: number,
  yy: number,
  color: string,
  width = 3,
) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.stroke();
}
function shape(c: Ctx, svg: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(svg));
}
function label(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size = 25,
  color = ink,
) {
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `650 ${size}px "Atkinson Hyperlegible Next Variable", sans-serif`;
  c.fillText(text, x, y);
}
function paper(c: Ctx, color: string) {
  c.fillStyle = color;
  c.fillRect(0, 0, 720, 430);
  for (let x = 15; x < 720; x += 22)
    for (let y = 14; y < 430; y += 22) dot(c, x, y, 1, "#314a4115");
}
function card(c: Ctx, text: string, width = 360) {
  c.fillStyle = "#fffaf0";
  c.beginPath();
  c.roundRect((720 - width) / 2, 347, width, 53, 18);
  c.fill();
  label(c, text, 360, 375, 26);
}

const apples: Artist = (c, step, t) => {
  paper(c, "#f3e6d1");
  shape(c, "M48 245 Q355 233 672 246 L643 298 Q354 314 77 298 Z", "#b88450");
  for (let k = 0; k < 7; k++)
    stroke(c, 94 + k * 80, 250, 105 + k * 80, 295, "#9d6b42", 3);
  const count = step === 0 ? 3 : 5;
  for (let i = 0; i < count; i++) {
    const p =
      step === 0
        ? limit(t * 3 - i)
        : step === 1 && i >= 3
          ? limit(t * 2.4 - (i - 3))
          : 1;
    c.save();
    c.translate(126 + i * 116, 217 - (1 - p) * 60);
    c.globalAlpha = 0.2 + 0.8 * p;
    shape(
      c,
      "M0 -18 C-33 -46 -49 -9 -32 17 Q-18 43 0 31 Q21 42 34 14 C52 -23 26 -39 0 -18Z",
      i % 2 ? "#cc6248" : "#a54339",
    );
    shape(c, "M1 -20 Q6 -44 32 -43 Q25 -19 1 -20Z", jade);
    stroke(c, 0, -17, -4, -35, "#644732", 5);
    dot(c, -16, -13, 5, "#edb596");
    if (p > 0.6) label(c, String(i + 1), 0, 1, 23, "#fff8e9");
    c.restore();
  }
  card(c, step === 0 ? "1  ·  2  ·  3" : step === 1 ? "3 + 2" : "5 apel");
};
const tens: Artist = (c, step, t) => {
  paper(c, "#e2eee5");
  const bars = step === 0 ? 1 : 2;
  for (let b = 0; b < bars; b++)
    for (let i = 0; i < 10; i++) {
      const gap = step === 0 ? (1 - t) * 5 : 0;
      const left = 130 + i * (32 + gap),
        top = 130 + b * 62;
      c.globalAlpha = b === 1 && step === 1 ? 0.18 + 0.82 * t : 1;
      c.fillStyle = b === 0 ? jade : "#317a85";
      c.fillRect(left, top, 31, 38);
      c.fillStyle = "#ffffff3a";
      c.fillRect(left + 3, top + 3, 25, 5);
    }
  c.globalAlpha = 1;
  if (step === 2)
    for (let i = 0; i < 4; i++) {
      c.globalAlpha = 0.15 + 0.85 * limit(t * 4 - i);
      c.fillStyle = clay;
      c.fillRect(515 + (i % 2) * 39, 137 + Math.floor(i / 2) * 45, 33, 38);
    }
  c.globalAlpha = 1;
  label(c, "Puluhan", 288, 285, 25);
  if (step === 2) label(c, "Satuan", 553, 285, 25);
  card(c, ["10 satuan = 1 puluhan", "10 + 10 = 20", "20 + 4 = 24"][step], 400);
};
const butterfly: Artist = (c, step, t) => {
  const sky = c.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, "#dcebd9");
  sky.addColorStop(1, "#afcfaa");
  c.fillStyle = sky;
  c.fillRect(0, 0, 720, 430);
  for (let i = 0; i < 6; i++)
    dot(c, i * 145, 438, 78 + (i % 3) * 18, "#87ae8d");
  c.save();
  c.translate(320, 226);
  stroke(c, -250, 90, 193, -91, "#634f3b", 15);
  shape(c, "M-49 18 Q-96 -104 -220 -82 Q-202 43 -49 18Z", "#579465");
  stroke(c, -196, -69, -50, 15, "#386f52", 3);
  shape(c, "M5 -4 Q75 -112 176 -68 Q110 31 5 -4Z", "#71a76e");
  stroke(c, 12, -8, 142, -61, "#508752", 3);
  if (step === 0) {
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = 0.3 + 0.7 * limit(t * 3 - i);
      dot(c, -116 + i * 18, -31 + (i % 2) * 9, 8, "#faf1b8");
    }
    c.globalAlpha = 1;
  }
  if (step === 1) {
    for (let i = 0; i < 8; i++)
      dot(
        c,
        -166 + t * 58 + i * 10,
        -43 + i * 2 + Math.sin(t * 10 + i) * 3,
        10,
        i % 2 ? "#dbbc53" : "#55924c",
      );
    dot(c, -94 + t * 58, -30, 11, "#37643d");
    dot(c, -90 + t * 58, -32, 2, "#fff3cf");
  }
  if (step === 2) {
    c.save();
    c.translate(104, -57);
    c.rotate(Math.sin(t * Math.PI * 2) * 0.08);
    stroke(c, 0, 0, 0, 16, "#657a47", 3);
    shape(c, "M0 12 Q-30 32 -8 84 Q4 104 15 66 Q32 30 0 12Z", "#597e4e");
    stroke(c, -7, 27, 10, 71, "#9aaf6c", 3);
    c.restore();
  }
  if (step === 3) {
    c.save();
    c.translate(31 + t * 130, -29 - Math.sin(t * Math.PI) * 32);
    c.scale(0.65 + 0.35 * Math.abs(Math.cos(t * Math.PI * 4)), 1);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      shape(
        c,
        "M0 3 C-11 -59 -91 -83 -74 -32 Q-66 -2 -18 13 C-87 13 -53 62 -21 38Z",
        "#b45c36",
      );
      shape(c, "M-13 -8 Q-32 -49 -57 -51 Q-59 -24 -13 -8Z", "#f2b454");
      dot(c, -35, 24, 8, "#f2be67");
      c.restore();
    }
    stroke(c, 0, -21, 0, 35, ink, 7);
    stroke(c, 0, -18, -10, -34, ink, 2);
    stroke(c, 0, -18, 10, -34, ink, 2);
    c.restore();
  }
  c.restore();
  card(
    c,
    ["Telur", "Larva • ulat", "Pupa • kepompong", "Kupu-kupu dewasa"][step],
  );
};
const numberLine: Artist = (c, step, t) => {
  paper(c, "#e3e9ed");
  const x = (v: number) => 360 + v * 66;
  stroke(c, 65, 226, 655, 226, ink, 4);
  for (let v = -4; v <= 4; v++) {
    stroke(c, x(v), 217, x(v), 236, ink, 3);
    label(c, String(v).replace("-", "−"), x(v), 261, 22);
  }
  const motion = step === 0 ? 0 : step === 1 ? t * 3 : 3;
  for (let i = 0; i < 3; i++) {
    const part = limit(motion - i);
    if (!part) continue;
    c.beginPath();
    c.strokeStyle = clay;
    c.lineWidth = 4;
    for (let k = 0; k <= 28; k++) {
      const u = (part * k) / 28,
        px = x(-2 + i + u),
        py = 210 - Math.sin(Math.PI * u) * 42;
      k ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
  }
  dot(
    c,
    x(-2 + motion),
    210 - Math.abs(Math.sin(motion * Math.PI)) * 42,
    11,
    jade,
  );
  card(c, ["Mulai di −2", "3 langkah ke kanan", "−2 + 3 = 1"][step]);
};
const balance: Artist = (c, step, t) => {
  paper(c, "#eee7d7");
  const y = 187;
  shape(c, "M325 306 L359 153 L395 306Z", "#638b82");
  stroke(c, 173, y - 41, 547, y - 41, ink, 8);
  dot(c, 360, y - 41, 11, honey);
  for (const x of [173, 547]) {
    stroke(c, x, y - 40, x - 77, 245, "#52696c", 3);
    stroke(c, x, y - 40, x + 77, 245, "#52696c", 3);
    c.save();
    c.translate(x, 246);
    shape(c, "M-85 -1 L85 -1 Q61 29 0 28 Q-60 29 -85 -1Z", "#bf8558");
    c.restore();
  }
  c.fillStyle = jade;
  c.fillRect(119, 198, 47, 44);
  label(c, "x", 142, 219, 28, "white");
  function chip(x: number, y0: number, a: number) {
    c.globalAlpha = a;
    dot(c, x, y0, 12, honey);
    stroke(c, x - 5, y0, x + 5, y0, "#7a5229", 2);
    c.globalAlpha = 1;
  }
  const remove = step === 0 ? 0 : step === 1 ? t : 1;
  for (const x of [183, 211, 568, 596]) chip(x, 229 - remove * 68, 1 - remove);
  for (const x of [489, 516, 543]) chip(x, 229, 1);
  card(c, ["x + 2 = 5", "x + 2 − 2 = 5 − 2", "x = 3"][step], 410);
};
const pattern: Artist = (c, step, t) => {
  paper(c, "#e0e9e3");
  const side = 90,
    left = 174,
    top = 141;
  function stick(
    x: number,
    y: number,
    xx: number,
    yy: number,
    p: number,
    color: string,
  ) {
    if (p <= 0) return;
    stroke(c, x, y, x + (xx - x) * p, y + (yy - y) * p, color, 10);
    dot(c, x, y, 4, "#ffe9bf");
  }
  const progress = step === 0 ? t : 1;
  stick(left, top, left, top + side, progress, ink);
  for (let k = 0; k < 4; k++) {
    const p =
      k === 0
        ? progress
        : k === 1
          ? step === 1
            ? t
            : step === 2
              ? 1
              : 0
          : step === 2
            ? limit(t * 2 - (k - 2))
            : 0;
    const x = left + k * side,
      color = k === 0 ? jade : k % 2 ? clay : "#4e7890";
    stick(x, top, x + side, top, p, color);
    stick(x + side, top, x + side, top + side, p, color);
    stick(x, top + side, x + side, top + side, p, color);
  }
  card(
    c,
    ["1 persegi • 4 batang", "2 persegi • 7 batang", "4, 7, 10, 13 batang"][
      step
    ],
    390,
  );
};
const translation: Artist = (c, step, t) => {
  paper(c, "#e5e9f0");
  const ox = 185,
    oy = 292,
    unit = 40;
  for (let i = 0; i <= 8; i++) {
    stroke(c, ox + i * unit, oy, ox + i * unit, oy - 5 * unit, "#abbac4", 1);
    label(c, String(i), ox + i * unit, oy + 18, 15);
  }
  for (let i = 1; i <= 5; i++) {
    stroke(c, ox, oy - i * unit, ox + 8 * unit, oy - i * unit, "#abbac4", 1);
    label(c, String(i), ox - 15, oy - i * unit, 15);
  }
  stroke(c, ox, oy, ox + 8 * unit + 12, oy, ink, 2);
  stroke(c, ox, oy, ox, oy - 5 * unit - 10, ink, 2);
  label(c, "x", ox + 8 * unit + 28, oy, 19);
  label(c, "y", ox, oy - 5 * unit - 24, 19);
  function triangle(dx: number, dy: number, ghost: boolean) {
    const x = ox + (1 + dx) * unit,
      y = oy - (1 + dy) * unit;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2 * unit, y);
    c.lineTo(x + unit, y - unit * 2);
    c.closePath();
    c.fillStyle = ghost ? "#fff9ef77" : "#439d8b77";
    c.fill();
    c.strokeStyle = ghost ? "#647882" : jade;
    c.lineWidth = 3;
    c.setLineDash(ghost ? [6, 5] : []);
    c.stroke();
    c.setLineDash([]);
    dot(c, x, y, 5, ghost ? ink : clay);
    label(c, dx > 0.1 ? "A′" : "A", x - 11, y - 10, 17);
  }
  if (step > 0) triangle(0, 0, true);
  const p = step === 0 ? 0 : step === 1 ? t : 1;
  triangle(3 * p, 2 * p, false);
  card(
    c,
    ["A (1, 1)", "Geser (+3, +2)", "A (1, 1)   →   A′ (4, 3)"][step],
    400,
  );
};
export const classArtists: Record<Exclude<Topic, "air" | "pecahan">, Artist> = {
  hitung: apples,
  puluhan: tens,
  kupu: butterfly,
  garis: numberLine,
  neraca: balance,
  pola: pattern,
  geser: translation,
};
