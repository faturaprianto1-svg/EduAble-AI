import { sceneText } from "./spokenCaption";
import { demonstrate } from "./demonstrations";
import type { Lesson, Topic, Frame } from "./lessons";
import { paintLessonLogical720x430 } from "./illustrations";
import {
  drawMotif,
  matchMotif,
  subjectMotif,
  type MotifId,
} from "./videoMotifs";
import { hasDiagram } from "./conceptIllustration";

type Brush = CanvasRenderingContext2D;
const ink = "#30213e",
  cream = "#fff9e9";
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const settle = (t: number) => 1 - (1 - clamp(t)) ** 3;
const display =
  '"Bricolage Grotesque", "Noto Greek", "Atkinson Extended", sans-serif';
const reading =
  '"Atkinson Hyperlegible Next Variable", "Noto Greek", "Atkinson Extended", "Bricolage Grotesque", sans-serif';

// Subject-specific sets keep incidental words in an example from changing the lesson.
export function motifFor(lesson: Lesson, index: number): MotifId {
  const frame = lesson.frames[index];
  const base = subjectMotif(lesson.subject);
  const term = matchMotif(frame.title, lesson.subject);
  const candidate = term || matchMotif(frame.caption, lesson.subject) || base;
  const allowed: Partial<Record<MotifId, MotifId[]>> = {
    garuda: [
      "sila1",
      "sila2",
      "sila3",
      "sila4",
      "sila5",
      "garuda",
      "bendera",
      "peta",
      "rumah",
      "sejarah",
    ],
    lab: [
      "lab",
      "tanaman",
      "air",
      "bumi",
      "tubuh",
      "energi",
      "tatasurya",
      "hewan",
      "makanan",
      "rumah",
      "peta",
      "uang",
    ],
    angka: [
      "garisbilangan",
      "geometri",
      "timbangan",
      "pecahan",
      "uang",
      "waktu",
      "angka",
    ],
    peta: ["sejarah", "rumah", "bumi", "uang", "peta", "bendera"],
    kitab: ["masjid", "kitab"],
    olahraga: ["tubuh", "olahraga", "makanan", "energi"],
    prakarya: ["prakarya", "tanaman", "komputer", "energi", "makanan", "uang"],
    komputer: ["komputer", "energi", "angka"],
  };
  return allowed[base]?.includes(candidate) ? candidate : base;
}

function fill(c: Brush, d: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
}
function disc(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function rect(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 0,
) {
  c.fillStyle = color;
  if (!r) {
    c.fillRect(x, y, w, h);
    return;
  }
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function backdrop(
  c: Brush,
  id: MotifId,
  time: number,
  page: number,
  frame: Frame,
) {
  const theatre = ["tari", "teater", "musik"].includes(id);
  const outdoors = [
    "tanaman",
    "air",
    "rumah",
    "bumi",
    "olahraga",
    "hewan",
    "masjid",
    "bendera",
    "peta",
    "sejarah",
  ].includes(id);
  const space = ["tatasurya", "komputer", "garisbilangan", "energi"].includes(
    id,
  );
  const blue = [
    "angka",
    "geometri",
    "timbangan",
    "pecahan",
    "lab",
    "waktu",
  ].includes(id);
  const [base, rim] = theatre
    ? ["#452748", "#9a3e59"]
    : outdoors
      ? ["#92d5df", "#fcdfa2"]
      : space
        ? ["#132d55", "#315e80"]
        : blue
          ? ["#a4cbd9", "#d7f1eb"]
          : ["#edb887", "#ffe2b3"];
  const sky = c.createLinearGradient(0, 0, 60, 430);
  sky.addColorStop(0, base);
  sky.addColorStop(1, rim);
  c.fillStyle = sky;
  c.fillRect(0, 0, 480, 430);
  if (theatre) {
    for (const x of [80, 388]) {
      const dx = 20 * Math.sin(time * 1.1);
      fill(c, `M${x} 0 L${100 + dx} 380 H${360 + dx} Z`, "#ffe1ba21");
    }
    fill(
      c,
      "M0 0 H148 Q85 231 34 247 L82 430 H0 Z M480 0 H314 Q350 184 435 243 L392 430 H480 Z",
      "#ad3a53",
    );
    fill(c, "M0 0 H98 Q53 210 0 236 M480 0 H354 Q405 210 480 226", "#cc5454");
    fill(c, "M0 342 Q232 319 480 345 V430 H0Z", "#bd795d");
    for (let x = 0; x < 480; x += 60) disc(c, x + 12, 406, 5, "#ffe986");
  } else if (outdoors) {
    disc(c, 358, 66, 37, "#fff1b8");
    for (const [x, y] of [
      [47, 78],
      [277, 53],
      [390, 110],
    ]) {
      const drift = 8 * Math.sin(time * 0.57 + x);
      for (let i = 0; i < 3; i++)
        disc(c, x + i * 19 + drift, y, i === 1 ? 20 : 13, "#fff9e9");
    }
    fill(c, "M0 270Q130 200 231 278 Q340 172 480 223 V430H0Z", "#66a68a");
    fill(c, "M0 337 Q144 253 270 330 Q381 289 480 342 V430H0Z", "#428a74");
    fill(c, "M0 351Q210 321 480 346V430H0Z", "#aace76");
    for (let i = 0; i < 15; i++) {
      const x = (i * 113) % 445,
        y = 367 + ((i * 17) % 58);
      rect(c, x, y, 2, 13, "#51763f");
      disc(c, x, y, 3, i % 2 ? "#fff0bd" : "#eb7955");
    }
  } else if (space) {
    for (let i = 0; i < 48; i++)
      disc(c, (i * 73) % 445, (i * 167) % 420, i % 5 ? 1 : 2, "#fffae6");
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(220, 215, 318 + i * 22, 128 + i * 38, -0.53, 0, 2 * Math.PI);
      c.strokeStyle = "#c4f8ff42";
      c.lineWidth = 1.6;
      c.stroke();
    }
  } else {
    if (blue)
      for (let i = 0; i <= 480; i += 26) {
        rect(c, i, 0, 1, 430, "#51729f25");
        rect(c, 0, i, 460, 1, "#51729f25");
      }
    disc(c, 220, 215, 176, "#fff9e873");
    fill(c, "M0 378Q178 325 480 361V430H0Z", blue ? "#60a59d" : "#d78d66");
    fill(c, "M0 373L122 410L105 430H0Z", cream);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(i * 17 + 22, 90);
      c.rotate(-0.34);
      rect(c, -5, -85, 10, 84, ["#d66953", "#407478", "#efab36"][i], 2);
      fill(c, "M-5 0 H5 L0 14Z", "#ffebc0");
      fill(c, "M-2 8H2L0 14Z", ink);
      c.restore();
    }
  }
  c.save();
  c.translate(225, 219);
  c.scale(1, 0.17);
  disc(c, 0, 799, 122, "#321c4028");
  c.restore();
  // A short entrance, then the mechanism inside the illustration takes over.
  c.save();
  const p = settle(time * 1.3);
  c.translate(224, 214 + 24 * (1 - p));
  c.scale(0.87 + 0.18 * p, 0.87 + 0.18 * p);
  if (!demonstrate(c, id, frame, time / 5)) drawMotif(c, id, time + page * 0.8);
  c.restore();
}

function lines(c: Brush, text: string, width: number) {
  const result: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const prev = result.at(-1);
    if (prev && c.measureText(prev + " " + word).width <= width)
      result[result.length - 1] += " " + word;
    else result.push(word);
  }
  return result;
}

// Text stays complete even for long compound terms, formulae and proper names.
function paragraph(
  c: Brush,
  text: string,
  width: number,
  height: number,
  start: number,
  family = display,
) {
  let size = start,
    rows: string[];
  do {
    c.font = `700 ${size}px ${family}`;
    rows = lines(c, text, width);
    if (rows.length * size * 1.13 <= height || size < 14) break;
    size -= 2;
  } while (true);
  return { rows, size };
}
function page(c: Brush, lesson: Lesson, index: number, t: number) {
  const f = lesson.frames[index];
  fill(c, "M463 0 L461 420 H960 V0Z", "#2d21442c");
  fill(c, "M451 0 Q430 199 450 420 H960 V0Z", cream);
  for (let y = 20; y < 420; y += 36) {
    disc(c, 464, y, 5, "#c9b8a3");
    rect(c, 434, y - 2, 32, 4, ink, 2);
  }
  const x = 504;
  rect(c, x, 0, 44, 63, "#673e77");
  fill(c, "M504 60H548V78L526 66L504 78Z", "#673e77");
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillStyle = "#fff9ec";
  c.font = `700 29px ${display}`;
  c.fillText(String(index + 1), 526, 35);
  c.textAlign = "left";
  c.fillStyle = "#5d4566";
  c.font = `700 21px ${reading}`;
  c.fillText(`Kelas ${lesson.grade}  /  ${lesson.subject}`, 566, 41, 358);
  const example = f.example;
  const head = paragraph(c, f.title, 410, example ? 162 : 257, 44);
  const y = example ? 170 : 213;
  c.fillStyle = ink;
  head.rows.forEach((s, i) =>
    c.fillText(
      s,
      x,
      y + (i - (head.rows.length - 1) / 2) * head.size * 1.13,
      414,
    ),
  );
  const underline = y + head.rows.length * head.size * 0.565 + 6;
  const w =
    Math.min(314, c.measureText(head.rows.at(-1)!).width) * settle(t * 3);
  c.beginPath();
  c.moveTo(x, underline);
  c.quadraticCurveTo(x + w * 0.6, underline - 6, x + w, underline);
  c.lineCap = "round";
  c.lineWidth = 6;
  c.strokeStyle = "#e3a330";
  c.stroke();
  if (example) {
    const sample = paragraph(c, example, 410, 124, 22, reading);
    c.fillStyle = "#24574f";
    sample.rows.forEach((s, i) =>
      c.fillText(s, x, 282 + (i + 0.5) * sample.size * 1.13, 414),
    );
  }
}

export function drawStudy(c: Brush, lesson: Lesson, index: number, t: number) {
  const id = motifFor(lesson, index);
  c.save();
  c.beginPath();
  c.rect(0, 0, 960, 420);
  c.clip();
  backdrop(c, id, t * 5, index, lesson.frames[index]);
  page(c, lesson, index, t);
  c.restore();
}

export function phrases(text: string) {
  const words = text.trim().split(/\s+/);
  const count = Math.ceil(text.length / 83);
  const groups: string[] = [];
  let rest = text.length,
    group = "";
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const max = rest / (count - groups.length);
    if (
      group &&
      groups.length < count - 1 &&
      group.length + 1 + word.length * 0.5 > max
    ) {
      groups.push(group);
      rest -= group.length + 1;
      group = "";
    }
    group += (group ? " " : "") + word;
  }
  if (group) groups.push(group);
  return groups;
}

const captions = new WeakMap<Frame, string[]>();
export function paintFilm(
  c: Brush,
  lesson: Lesson,
  topic: Topic | null,
  index: number,
  t: number,
) {
  const frame = lesson.frames[index];
  c.save();
  // All shots and subtitles share a 16:9 coordinate system across batch and browser exports.
  c.scale(c.canvas.width / 960, c.canvas.height / 540);
  const diagram = topic || hasDiagram(lesson, frame);
  if (diagram) {
    rect(c, 0, 0, 960, 430, cream);
    c.save();
    c.beginPath();
    c.rect(0, 0, 700, 420);
    c.clip();
    c.scale(700 / 720, 420 / 430);
    paintLessonLogical720x430(c, topic, index, t, lesson);
    c.restore();
    rect(c, 700, 0, 260, 420, cream);
    rect(c, 729, 0, 43, 57, "#673e77");
    fill(c, "M729 55 H772 V74 L751 63 L729 74Z", "#673e77");
    c.fillStyle = cream;
    c.font = `700 29px ${display}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(index + 1), 750, 34);
    c.fillStyle = "#53386b";
    c.font = `700 20px ${reading}`;
    c.textAlign = "left";
    c.fillText("Kelas " + lesson.grade, 787, 35, 147);
    const head = paragraph(c, frame.title, 209, 237, 38);
    c.fillStyle = ink;
    head.rows.forEach((s, i) =>
      c.fillText(
        s,
        729,
        210 + (i - (head.rows.length - 1) / 2) * head.size * 1.13,
        209,
      ),
    );
    rect(c, 729, 343, 151 * settle(t * 3), 6, "#e3a330", 3);
    c.fillStyle = "#503561";
    c.font = `700 19px ${display}`;
    c.fillText(lesson.subject, 729, 380, 203);
  } else drawStudy(c, lesson, index, t);
  rect(c, 0, 420, 960, 120, "#221b32");
  let parts = captions.get(frame);
  if (!parts) {
    parts = phrases(sceneText(frame));
    captions.set(frame, parts);
  }
  const part = parts[Math.min(parts.length - 1, Math.floor(t * parts.length))];
  const sub = paragraph(c, part, 875, 88, 30, reading);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#fffdf3";
  sub.rows.forEach((s, i) =>
    c.fillText(
      s,
      480,
      475 + (i - (sub.rows.length - 1) / 2) * sub.size * 1.13,
      875,
    ),
  );
  const w = 960 / lesson.frames.length;
  lesson.frames.forEach((_, i) =>
    rect(c, w * i, 532, w - 3, 8, i < index ? "#84c5ad" : "#665772"),
  );
  rect(c, w * index, 532, (w - 3) * t, 8, "#ffc654");
  c.restore();
}
