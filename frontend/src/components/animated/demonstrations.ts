import type { Frame } from "./lessons";
import type { MotifId } from "./videoMotifs";

type Brush = CanvasRenderingContext2D;
const dark = "#2e2743",
  paper = "#fffbeb",
  orange = "#e77b45",
  green = "#277968",
  gold = "#f5c443";
const limit = (t: number) => Math.max(0, Math.min(t, 1));
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * limit(t));
const turn = 2 * Math.PI;

function box(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 8,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
function ball(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fillStyle = color;
  c.fill();
}
function line(
  c: Brush,
  x: number,
  y: number,
  u: number,
  v: number,
  col: string,
  w = 4,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = "round";
  c.stroke();
}
function caption(
  c: Brush,
  value: string,
  x: number,
  y: number,
  size: number,
  color = dark,
  width = 310,
) {
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.font = `700 ${size}px "Bricolage Grotesque", "Noto Greek", "Atkinson Extended", sans-serif`;
  c.fillText(value, x, y, width);
}

// Use the lesson's own examples, so a written expression, word or quote can
// be followed in the drawing while it is being explained.
export function demonstrate(
  c: Brush,
  id: MotifId,
  f: Frame,
  t: number,
): boolean {
  const concept = f.title.toLowerCase();
  const text = [f.example, f.caption].filter(Boolean).join(" ");
  if (
    ["angka", "geometri", "pecahan"].includes(id) &&
    /π|keliling lingkaran|lingkaran & mean/.test(concept + " " + text)
  ) {
    const radius = 102;
    const angle = -Math.PI / 2 + turn * ease(t * 1.5);
    ball(c, 0, -41, radius + 6, dark);
    ball(c, 0, -41, radius, paper);
    c.beginPath();
    c.arc(0, -41, radius, -Math.PI / 2, angle);
    c.lineWidth = 12;
    c.strokeStyle = green;
    c.stroke();
    const u = radius * Math.cos(angle),
      v = -41 + radius * Math.sin(angle);
    line(c, 0, -41, u, v, orange, 7);
    ball(c, u, v, 10, orange);
    ball(c, 0, -41, 7, dark);
    const sample = /jari-jari 7 cm/i.test(text) && /44 cm/.test(text);
    caption(c, sample ? "7 cm" : "r", u * 0.5 + 22, (v - 41) * 0.5 - 18, 28);
    box(c, -161, 86, 322, 73, dark, 18);
    caption(
      c,
      sample ? (t < 0.6 ? "K = 2 × π × 7" : "K = 44 cm") : "K = 2πr",
      0,
      sample ? 123 : 107,
      32,
      gold,
    );
    if (!sample) caption(c, "L = πr²", 0, 141, 29, paper);
    return true;
  }
  if (
    /listrik|stopkontak/.test(concept) &&
    /bahaya|keselamatan|basah|sengat|aman/.test(
      concept + " " + text.toLowerCase(),
    )
  ) {
    box(c, -111, -122, 222, 197, dark, 27);
    box(c, -104, -124, 208, 189, paper, 21);
    ball(c, 0, -29, 78, "#e3d8c8");
    for (const x of [-31, 31]) ball(c, x, -29, 13, dark);
    const level = ease(t * 3);
    c.beginPath();
    c.arc(0, -28, 127, -Math.PI / 2, -Math.PI / 2 + turn * level);
    c.lineWidth = 13;
    c.strokeStyle = "#b83133";
    c.stroke();
    line(
      c,
      -90,
      -118,
      -90 + 180 * ease(t * 4 - 1),
      -118 + 180 * ease(t * 4 - 1),
      "#b83133",
      16,
    );
    box(c, -143, 111, 286, 48, gold);
    caption(c, "Awas listrik!", 0, 136, 30);
    return true;
  }
  if (
    id === "geometri" &&
    /keliling/.test(concept) &&
    !/lingkaran|segitiga|trapesium|layang|belah ketupat/.test(concept)
  ) {
    const x = /persegi(?! panjang)/.test(concept) ? 96 : 135;
    const y = 96;
    box(c, -x, -y, 2 * x, 2 * y, paper, 0);
    const points = [
      [-x, -y],
      [x, -y],
      [x, y],
      [-x, y],
      [-x, -y],
    ];
    for (let j = 0; j < 4; j++) {
      const [u, v] = points[j],
        [a, b] = points[j + 1];
      line(c, u, v, a, b, dark, 10);
      const r = limit(t * 5 - j);
      if (r > 0) {
        line(c, u, v, u + (a - u) * r, v + (b - v) * r, green, 10);
        if (r < 1 || j === 3)
          ball(c, u + (a - u) * r, v + (b - v) * r, 14, orange);
      }
    }
    caption(c, "Keliling", 0, 0, 34);
    return true;
  }
  if (
    (id === "seni" || id === "prakarya") &&
    /anyam|tenun|jalin|selang-seling/.test(concept)
  ) {
    box(c, -137, -136, 274, 272, "#7a412b");
    box(c, -128, -127, 256, 254, "#fff0c5");
    for (let j = 0; j < 7; j++)
      box(c, -118 + j * 35, -147, 25, 294, j % 2 ? green : "#4b9b82", 4);
    for (let j = 0; j < 7; j++) {
      const width = 286 * ease(t * 9 - j);
      c.save();
      c.beginPath();
      c.rect(-143, -140, width, 280);
      c.clip();
      const y = -118 + j * 35;
      box(c, -143, y, 286, 25, j % 2 ? orange : gold, 4);
      for (let k = j % 2; k < 7; k += 2)
        box(c, -118 + k * 35, y - 4, 25, 33, k % 2 ? green : "#4b9b82", 2);
      c.restore();
    }
    return true;
  }
  if (
    id === "seni" &&
    /garis|unsur titik|vertikal|horizontal|diagonal/.test(concept)
  ) {
    box(c, -152, -128, 310, 267, "#74576e");
    box(c, -159, -135, 310, 267, paper);
    const diagonal = /diagonal|miring/.test(concept);
    for (let i = 0; i < 3; i++) {
      const x = -96 + 94 * i;
      const p = ease(t * 4 - i);
      const dx = i === 0 ? 0 : i === 1 ? 66 : diagonal ? 60 : 0;
      const dy = i === 0 ? -150 : i === 1 ? 0 : -135;
      const start = x - dx * 0.5,
        y = i === 1 ? -13 : 54;
      const color = [orange, green, "#855695"][i];
      let px = start,
        py = y;
      for (let j = 1; j <= 28; j++) {
        const k = (p * j) / 28;
        const u =
            start +
            k * dx +
            (i === 2 && !diagonal ? Math.sin(k * turn * 1.3) * 24 : 0),
          v = y + dy * k;
        line(c, px, py, u, v, color, 8);
        px = u;
        py = v;
      }
      ball(c, px, py, 9, dark);
      caption(
        c,
        i === 0
          ? "Tegak"
          : i === 1
            ? "Datar"
            : diagonal
              ? "Miring"
              : "Lengkung",
        x,
        93,
        19,
        dark,
        86,
      );
    }
    return true;
  }
  if (id === "seni" && /simetri|batik|motif|ragam hias|ornamen/.test(concept)) {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * turn) / 8);
      const u = ease(t * 11 - i);
      c.scale(u, u);
      c.beginPath();
      c.ellipse(0, -78, 24, 75, 0, 0, turn);
      c.fillStyle = i % 2 ? orange : green;
      c.fill();
      ball(c, 0, -108, 12, paper);
      line(c, 0, -28, 0, -80, gold, 5);
      c.restore();
    }
    ball(c, 0, 0, 31, dark);
    ball(c, 0, 0, 22, gold);
    return true;
  }
  if (
    id === "musik" &&
    /tempo|ketuk|ritm|irama|birama|metronom/.test(concept)
  ) {
    const beats = /cepat|allegro/.test(concept)
      ? 12
      : /lambat|adagio/.test(concept)
        ? 5
        : 8;
    const x = t * beats;
    c.beginPath();
    c.moveTo(-96, 80);
    c.lineTo(-31, -126);
    c.lineTo(31, -126);
    c.lineTo(96, 80);
    c.closePath();
    c.fillStyle = "#ca6a46";
    c.fill();
    box(c, -105, 73, 210, 16, gold);
    c.save();
    c.translate(0, 35);
    c.rotate(Math.cos(x * Math.PI) * 0.65);
    line(c, 0, 18, 0, -181, paper, 8);
    box(c, -19, -104, 38, 33, gold);
    c.restore();
    ball(c, 0, 35, 14, dark);
    const n = /3\/4|tiga ketuk/.test(concept) ? 3 : 4;
    for (let i = 0; i < n; i++)
      ball(
        c,
        (i - (n - 1) * 0.5) * 60,
        126,
        i === Math.floor(x) % n ? 17 : 10,
        i === Math.floor(x) % n ? gold : paper,
      );
    return true;
  }
  if (
    id === "tari" &&
    /lantai|formasi|ruang|kelompok|diagonal|lingkaran|pola gerak/.test(concept)
  ) {
    box(c, -167, -135, 334, 268, "#ffdd9b");
    for (let i = 0; i < 7; i++)
      line(c, -167, -100 + 33 * i, 167, -100 + 33 * i, "#edbd80", 2);
    const p = ease(t * 1.8 - 0.12);
    for (let i = 0; i < 6; i++) {
      const a = (turn * i) / 6 - Math.PI / 2;
      const start = (i - 2.5) * 51;
      const x = /vertikal/.test(concept)
        ? 0
        : /diagonal|horizontal|lurus/.test(concept)
          ? start
          : Math.cos(a) * 106;
      const y = /diagonal|vertikal/.test(concept)
        ? -start * 0.72
        : /horizontal|lurus/.test(concept)
          ? 0
          : Math.sin(a) * 95;
      c.save();
      c.translate(start * (1 - p) + x * p, y * p);
      c.rotate(Math.sin(t * turn * 2 + i) * 0.36);
      line(c, -16, -6, 16, 6, dark, 5);
      ball(c, 0, 0, 14, i % 2 ? "#a84451" : green);
      ball(c, 0, -5, 8, paper);
      c.restore();
    }
    return true;
  }
  if (
    id === "teater" &&
    /cerita|naskah|alur|adegan|babak|dialog/.test(concept)
  ) {
    const steps = ["Awal", "Tengah", "Akhir"];
    for (let i = 0; i < 3; i++) {
      const y = -85 + i * 86,
        p = ease(t * 4 - i);
      const x = 12 * (1 - p);
      box(c, -133 + x, y - 32, 266, 64, p > 0.5 ? paper : "#ead8d0");
      ball(c, -95 + x, y, 21, p > 0.5 ? green : dark);
      caption(c, String(i + 1), -95 + x, y, 25, paper);
      caption(c, steps[i], 14 + x, y, 27);
      if (p > 0.05)
        line(c, -54 + x, y + 21, -54 + x + 145 * p, y + 21, orange, 4);
    }
    return true;
  }
  if (id === "huruf" || id === "english" || id === "komputer") {
    const quote = [...text.matchAll(/['"“‘]([^'”’"\n]{2,40})['"”’‘]/g)]
      .map((m) => m[1])
      .filter((s) => /[a-zA-Z]/.test(s));
    if (quote.length) {
      const phrases = quote.slice(0, 3);
      phrases.forEach((value, i) => {
        const y = (i - (phrases.length - 1) / 2) * 95;
        const on =
          Math.min(phrases.length - 1, Math.floor(t * phrases.length)) === i;
        const x = (i % 2 ? 1 : -1) * (8 + 15 * (1 - ease(t * 5 - i)));
        box(c, x - 150, y - 35, 300, 74, dark, 20);
        box(c, x - 150, y - 42, 300, 74, on ? gold : paper, 20);
        caption(c, value, x, y - 6, value.length > 16 ? 24 : 34, dark, 270);
      });
      return true;
    }
  }
  if (
    id === "komputer" &&
    /algoritma|langkah|urutan|diagram alir|dekomposisi/.test(concept)
  ) {
    const labels = ["Masukan", "Proses", "Keluaran"];
    for (let i = 0; i < 3; i++) {
      const y = -110 + i * 110;
      const phase = limit(t * 3 - i);
      box(c, -106, y - 31, 212, 62, phase > 0 ? gold : paper, i === 1 ? 4 : 31);
      caption(c, labels[i], 0, y, 26);
      if (i < 2) {
        line(c, 0, y + 31, 0, y + 79, paper, 4);
        ball(c, 0, y + 31 + phase * 48, 8, gold);
      }
    }
    return true;
  }
  if (
    ["angka", "timbangan", "pecahan", "geometri", "garisbilangan"].includes(id)
  ) {
    const equation = text.match(
      /\b\d+(?:[.,]\d+)?\s*[+×÷\-−x:]\s*\d+(?:[.,]\d+)?\s*=\s*[-−]?\d+(?:[.,]\d+)?(?=\s|[.?!,;)]|$)/,
    );
    if (equation) {
      const [left, right] = equation[0].split("=");
      box(c, -166, -132, 332, 255, "#b8804c");
      box(c, -156, -122, 312, 233, "#254d47");
      caption(c, left.trim(), 0, -53, 49, paper, 274);
      line(c, -117, 0, -117 + 234 * ease(t * 3), 0, paper, 3);
      c.save();
      c.globalAlpha = ease(t * 3 - 1.2);
      caption(c, "= " + right.trim(), 0, 56, 47, gold, 272);
      c.restore();
      box(c, 69, 105, 54, 9, paper);
      return true;
    }
  }
  return false;
}
