import { conceptSymbol } from "./conceptSymbols";
import type { Frame, Lesson } from "./lessons";

type Ctx = CanvasRenderingContext2D;
const dark = "#253f44",
  green = "#276c5a",
  cream = "#fff9ed",
  gold = "#d99c4b";
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 12,
) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function circle(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function line(
  c: Ctx,
  x: number,
  y: number,
  X: number,
  Y: number,
  color: string,
  width = 3,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
function words(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
  maxLines: number,
  color = dark,
) {
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let lines: string[] = [];
  for (let font = size; font >= 14; font -= 2) {
    c.font = `700 ${font}px "Atkinson Hyperlegible Next Variable",sans-serif`;
    size = font;
    lines = [""];
    for (const word of text.split(/\s+/)) {
      const i = lines.length - 1,
        joined = lines[i] ? lines[i] + " " + word : word;
      if (lines[i] && c.measureText(joined).width > width) lines.push(word);
      else lines[i] = joined;
    }
    if (lines.length <= maxLines) break;
  }
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] += "…";
  }
  lines.forEach((l, i) =>
    c.fillText(l, x, y + (i - (lines.length - 1) / 2) * (size + 4), width),
  );
}
function arrow(
  c: Ctx,
  x: number,
  y: number,
  X: number,
  Y: number,
  p: number,
  color = green,
) {
  const t = clamp(p),
    dx = X - x,
    dy = Y - y,
    px = x + dx * t,
    py = y + dy * t;
  line(c, x, y, px, py, color, 3);
  if (t > 0.9) {
    const a = Math.atan2(dy, dx);
    for (const s of [-1, 1])
      line(
        c,
        X,
        Y,
        X - 10 * Math.cos(a + s * 0.48),
        Y - 10 * Math.sin(a + s * 0.48),
        color,
        3,
      );
  }
}
type Visual =
  | { kind: "map" }
  | { kind: "chain"; parts: string[] }
  | { kind: "sum"; a: number; b: number; op: string }
  | { kind: "fraction"; a: number; b: number }
  | { kind: "colors"; items: [string, string][] };
const pigments: Record<string, string> = {
  merah: "#bd5248",
  kuning: "#edbd4b",
  biru: "#5383b1",
  hijau: "#559769",
  jingga: "#d3834c",
  ungu: "#9373a7",
  putih: "#f8f7ef",
  hitam: "#3a424d",
};
function visualFor(lesson: Lesson, frame: Frame): Visual {
  const src = (frame.example || "") + " " + frame.caption;
  const chain = (frame.example || frame.caption)
    .split(/\s*(?:→|->|⟶)\s*/)
    .map((v) => v.trim().replace(/[.;]$/, ""));
  if (
    chain.length >= 2 &&
    chain.length <= 5 &&
    chain.every((v) => v && v.length <= 80)
  )
    return { kind: "chain", parts: chain };
  if (/Matematika/i.test(lesson.subject)) {
    const sum = src.match(
      /(?:^|\s)(\d{1,2})\s*([+−-])\s*(\d{1,2})\s*=\s*(\d+)\b/,
    );
    if (sum) {
      const a = +sum[1],
        b = +sum[3],
        op = sum[2],
        answer = +sum[4];
      if (
        a > 0 &&
        b > 0 &&
        a <= 12 &&
        b <= 12 &&
        answer <= 18 &&
        answer === (op === "+" ? a + b : a - b)
      )
        return { kind: "sum", a, b, op };
    }
    const frac = src.match(/\b([1-9])\s*\/\s*(\d{1,2})\b/);
    if (frac && +frac[2] >= 2 && +frac[2] <= 12 && +frac[1] <= +frac[2])
      return { kind: "fraction", a: +frac[1], b: +frac[2] };
  }
  if (/warna/i.test(lesson.name + " " + frame.title)) {
    const found = Object.entries(pigments).filter(([key]) =>
      new RegExp("\\b" + key + "\\b", "i").test(src),
    );
    if (found.length >= 2) return { kind: "colors", items: found.slice(0, 4) };
  }
  return { kind: "map" };
}
const visuals = new WeakMap<Frame, Visual>();
function map(c: Ctx, lesson: Lesson, index: number, t: number) {
  const nodes = lesson.frames;
  const ys = nodes.map((_, i) =>
    nodes.length === 1 ? 216 : 100 + (i * 233) / (nodes.length - 1),
  );
  const x = 166,
    y = 220;
  conceptSymbol(c, lesson.subject, lesson.name + " " + nodes[index].title, t);
  ys.forEach((row, i) => {
    c.strokeStyle = i === index ? green : "#94aba4";
    c.lineWidth = i === index ? 4 : 2;
    c.beginPath();
    c.moveTo(267, y);
    c.bezierCurveTo(325, y, 324, row, 379, row);
    c.stroke();
    if (i === index) {
      const u = t * t * (3 - 2 * t),
        inv = 1 - u;
      circle(
        c,
        inv ** 3 * 267 +
          3 * inv * inv * u * 325 +
          3 * inv * u * u * 324 +
          u ** 3 * 379,
        inv ** 3 * y +
          3 * inv * inv * u * y +
          3 * inv * u * u * row +
          u ** 3 * row,
        7,
        gold,
      );
    }
  });
  box(c, 44, 163, 226, 114, green, 28);
  words(c, lesson.name, x - 9, 220, 194, 25, 3, cream);
  nodes.forEach((node, i) => {
    const active = i === index;
    box(c, 378, ys[i] - 38, 302, 76, active ? "#dfb66d" : "#f6f4e9", 16);
    circle(c, 402, ys[i], 5, active ? dark : "#8da49e");
    words(c, node.title, 541, ys[i], 250, 20, 3);
  });
}
export function drawConcepts(c: Ctx, lesson: Lesson, index: number, t: number) {
  const frame = lesson.frames[index];
  let model = visuals.get(frame);
  if (!model) {
    model = visualFor(lesson, frame);
    visuals.set(frame, model);
  }
  const gradient = c.createLinearGradient(0, 0, 720, 430);
  gradient.addColorStop(0, "#e5ede4");
  gradient.addColorStop(1, "#efe6d4");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 720, 430);
  for (let x = 12; x < 720; x += 22)
    for (let y = 12; y < 430; y += 22) circle(c, x, y, 0.9, "#59796f28");
  if (model.kind === "map") {
    map(c, lesson, index, t);
    return;
  }
  if (model.kind === "chain") {
    const n = model.parts.length,
      w = Math.min(176, 600 / n),
      gap = (650 - n * w) / (n - 1);
    model.parts.forEach((part, i) => {
      const x = 35 + i * (w + gap),
        p = clamp(t * n - i);
      if (i < n - 1)
        arrow(c, x + w, 224, x + w + gap - 4, 224, clamp(t * n - i));
      box(
        c,
        x,
        165,
        w,
        116,
        i === Math.min(n - 1, Math.floor(t * n)) ? green : cream,
        15,
      );
      words(
        c,
        part,
        x + w / 2,
        223,
        w - 12,
        19,
        4,
        i === Math.min(n - 1, Math.floor(t * n)) ? cream : dark,
      );
      if (p > 0) box(c, x + 7, 270, (w - 14) * p, 4, gold, 2);
    });
    return;
  }
  if (model.kind === "colors") {
    const n = model.items.length;
    model.items.forEach(([name, color], i) => {
      const x = ((i + 0.5) * 620) / n + 50,
        p = clamp(t * n - i);
      circle(c, x, 209, 38 + 15 * p, "#9bb0a4");
      circle(c, x, 209, 35 + 15 * p, color);
      words(c, name, x, 284, 130, 23, 1);
    });
    return;
  }
  if (model.kind === "fraction") {
    const { a, b } = model;
    const w = 500 / b;
    for (let i = 0; i < b; i++) {
      const x = 110 + i * w;
      box(c, x, 170, w - 3, 88, "#fdfbf0", 5);
      if (i < a) {
        const h = clamp(t * a - i) * 83;
        if (h > 0) box(c, x + 2, 255 - h, w - 7, h, green, 3);
      }
    }
    words(c, `${a} / ${b}`, 360, 304, 450, 40, 1);
    return;
  }
  const { a, b, op } = model;
  const total = op === "+" ? a + b : a;
  for (let i = 0; i < total; i++) {
    const x = 162 + (i % 9) * 49,
      y = 166 + Math.floor(i / 9) * 54;
    let alpha = 1;
    const p = clamp(t * b - (i - (op === "+" ? a : a - b)));
    if (op === "+" && i >= a) alpha = 0.15 + 0.85 * p;
    if (op !== "+" && i >= a - b) alpha = 1 - 0.85 * p;
    c.globalAlpha = alpha;
    circle(c, x, y, 18, i >= (op === "+" ? a : a - b) ? gold : green);
    c.globalAlpha = 1;
  }
  words(
    c,
    `${a} ${op === "+" ? "+" : "−"} ${b} = ${op === "+" ? a + b : a - b}`,
    360,
    303,
    480,
    37,
    1,
  );
}

export function hasDiagram(lesson: Lesson, frame: Frame) {
  let model = visuals.get(frame);
  if (!model) {
    model = visualFor(lesson, frame);
    visuals.set(frame, model);
  }
  return model.kind !== "map";
}
