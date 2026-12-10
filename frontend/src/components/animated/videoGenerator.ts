import {
  releaseNarrationSource,
  resolveQuestionNarration,
} from "../../services/questionNarration";
import type { Lesson, Topic } from "./lessons";
import {
  drawMotif,
  matchMotif,
  pickLessonMotif,
  themeFor,
  type MotifId,
  type VideoTheme,
} from "./videoMotifs";

export type VideoChapter = {
  index: number;
  title: string;
  caption: string;
  example?: string;
  motif: MotifId;
  startSec: number;
  endSec: number;
};

export type GeneratedLessonVideo = {
  videoUrl: string;
  vttUrl: string;
  mimeType: string;
  extension: "webm" | "mp4";
  filename: string;
  durationSec: number;
  chapters: VideoChapter[];
  narrationMode: "embedded" | "synced-speech";
  motif: MotifId;
  source: "studio" | "gemini-omni";
  interactionId?: string;
};

export type VideoRenderProgress = {
  phase: string;
  percent: number;
};

const videoCache = new Map<string, GeneratedLessonVideo>();

export function getCachedLessonVideo(cacheKey: string): GeneratedLessonVideo | null {
  return videoCache.get(cacheKey) || null;
}

export function setCachedLessonVideo(cacheKey: string, video: GeneratedLessonVideo) {
  videoCache.set(cacheKey, video);
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "modul-eduable"
  );
}

function formatVttTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const totalMs = Math.round(clamped * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return (
    String(hours).padStart(2, "0") +
    ":" +
    String(mins).padStart(2, "0") +
    ":" +
    String(secs).padStart(2, "0") +
    "." +
    String(ms).padStart(3, "0")
  );
}

export function buildWebVttBlobUrl(chapters: VideoChapter[]): string {
  const lines = ["WEBVTT", ""];
  for (const ch of chapters) {
    lines.push(String(ch.index + 1));
    lines.push(`${formatVttTime(ch.startSec)} --> ${formatVttTime(ch.endSec)}`);
    lines.push(`${ch.title}: ${ch.caption.replace(/\s+/g, " ").trim()}`);
    lines.push("");
  }
  const blob = new Blob([lines.join("\n")], { type: "text/vtt;charset=utf-8" });
  return URL.createObjectURL(blob);
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (val) => {
        window.clearTimeout(id);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(id);
        reject(err);
      },
    );
  });
}

function pickSupportedMimeType(): { mimeType: string; extension: "webm" | "mp4" } {
  const candidates: Array<{ mimeType: string; extension: "webm" | "mp4" }> = [
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
  ];
  if (typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function") {
    for (const item of candidates) {
      if (MediaRecorder.isTypeSupported(item.mimeType)) return item;
    }
  }
  return { mimeType: "video/webm", extension: "webm" };
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current) {
    const consumedWords = lines.join(" ").split(/\s+/).filter(Boolean).length;
    const remaining = words.slice(consumedWords).join(" ");
    let tail = remaining || current;
    while (tail.length > 4 && ctx.measureText(tail).width > maxWidth) {
      tail = tail.slice(0, -2).trimEnd() + "…";
    }
    lines.push(tail);
  }
  return lines.slice(0, maxLines);
}

const STOPWORDS = new Set([
  "yang", "dan", "atau", "dengan", "untuk", "pada", "dalam", "dari", "oleh",
  "adalah", "itu", "ini", "akan", "tidak", "bisa", "dapat", "juga", "agar",
  "saat", "sebagai", "seperti", "secara", "lebih", "sangat", "semua", "setiap",
  "kita", "kamu", "mereka", "cara", "arti", "makna", "tentang", "serta", "maupun",
]);

function extractKeywordChips(title: string, caption: string): string[] {
  const words = `${title} ${caption}`
    .replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w.toLowerCase()));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w.charAt(0).toUpperCase() + w.slice(1));
    if (out.length >= 3) break;
  }
  return out;
}

function scheduleSceneAudioBed(
  audioCtx: AudioContext,
  destination: AudioNode,
  when: number,
  durationSec: number,
  stepIndex: number,
  withWarmPad: boolean,
) {
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  const root = scale[stepIndex % 5] * 2;
  const third = scale[(stepIndex + 2) % scale.length];
  const fifth = scale[(stepIndex + 4) % scale.length];

  // Crisp gentle transition chime at chapter start
  for (const [freq, delay] of [
    [root, 0],
    [fifth, 0.08],
  ] as const) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when + delay);
    gain.gain.setValueAtTime(0.0001, when + delay);
    gain.gain.linearRampToValueAtTime(0.026, when + delay + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + delay + 0.48);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(when + delay);
    osc.stop(when + delay + 0.52);
  }

  // Soft studio ambient harmonic pad underneath synced voiceover
  if (withWarmPad && durationSec > 0.6) {
    for (const freq of [root * 0.5, third * 0.5]) {
      const pad = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      pad.type = "triangle";
      pad.frequency.setValueAtTime(freq, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.011, when + 0.35);
      gain.gain.setValueAtTime(0.011, Math.max(when + 0.4, when + durationSec - 0.35));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);
      pad.connect(gain);
      gain.connect(destination);
      pad.start(when);
      pad.stop(when + durationSec + 0.04);
    }
  }
}

function drawCreativeBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: VideoTheme,
  totalElapsed: number,
  seedOffset: number,
) {
  const W = 1280;
  const H = 720;

  // Rich atmospheric gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, theme.bg[0]);
  grad.addColorStop(1, theme.bg[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Slowly drifting soft aurora blobs
  const blobs = [
    { x: 220 + Math.sin(totalElapsed * 0.4 + seedOffset) * 70, y: 180 + Math.cos(totalElapsed * 0.35) * 45, r: 290, alpha: 0.16, col: theme.accent },
    { x: 1020 + Math.cos(totalElapsed * 0.32 + seedOffset) * 80, y: 460 + Math.sin(totalElapsed * 0.42) * 55, r: 320, alpha: 0.14, col: theme.soft },
    { x: 640 + Math.sin(totalElapsed * 0.25) * 90, y: 600, r: 260, alpha: 0.12, col: theme.accent },
  ];
  for (const b of blobs) {
    const rg = ctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
    rg.addColorStop(0, b.col);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.globalAlpha = b.alpha;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle editorial dot grid
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  for (let gx = 48; gx < W; gx += 52) {
    for (let gy = 72; gy < H - 80; gy += 52) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Floating twinkling sparkles & geometric confetti
  for (let i = 0; i < 16; i++) {
    const sp = totalElapsed * (0.35 + (i % 5) * 0.08) + i * 1.9 + seedOffset;
    const px = ((i * 173 + Math.sin(sp) * 52) % W + W) % W;
    const py = ((i * 109 + Math.cos(sp * 0.75) * 38) % (H - 120) + (H - 120)) % (H - 120) + 40;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(sp * 1.4));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sp * 0.5);
    ctx.globalAlpha = 0.24 * tw;
    ctx.fillStyle = i % 2 === 0 ? theme.accent : theme.soft;
    if (i % 3 === 0) {
      // 4-point diamond star
      const s = 5 + (i % 4) * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.38, -s * 0.38);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.38, s * 0.38);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.38, s * 0.38);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.38, -s * 0.38);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 3 + (i % 4) * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMotifSpotlight(
  ctx: CanvasRenderingContext2D,
  motif: MotifId,
  theme: VideoTheme,
  cx: number,
  cy: number,
  scale: number,
  sceneElapsed: number,
  totalElapsed: number,
) {
  const enter = easeOutBack(Math.min(1, sceneElapsed / 0.58));
  const floatY = Math.sin(totalElapsed * 1.7) * 7;

  ctx.save();
  ctx.translate(cx, cy + floatY);

  // Rotating subtle radial sunbeams behind motif
  ctx.save();
  ctx.rotate(totalElapsed * 0.14);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -235 * scale);
    ctx.lineTo(22, -235 * scale);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 250, 230, 0.065)";
    ctx.fill();
  }
  ctx.restore();

  // Concentric decorative orbit ring
  ctx.save();
  ctx.scale(enter, enter);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -totalElapsed * 18;
  ctx.beginPath();
  ctx.arc(0, 0, 198 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Glowing frosted circular stage plate
  const plateGrad = ctx.createRadialGradient(0, -24, 18, 0, 0, 184 * scale);
  plateGrad.addColorStop(0, "rgba(255, 252, 244, 0.24)");
  plateGrad.addColorStop(0.75, "rgba(255, 252, 244, 0.11)");
  plateGrad.addColorStop(1, "rgba(255, 252, 244, 0.02)");
  ctx.fillStyle = plateGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 184 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 184 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Draw the animated topic motif!
  ctx.save();
  ctx.scale(scale * 0.96, scale * 0.96);
  drawMotif(ctx, motif, totalElapsed);
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

function drawStoryCard(
  ctx: CanvasRenderingContext2D,
  chapter: VideoChapter,
  theme: VideoTheme,
  x: number,
  y: number,
  w: number,
  h: number,
  sceneElapsed: number,
  slideDir: 1 | -1,
) {
  const p = easeOutCubic(Math.min(1, sceneElapsed / 0.52));
  const offsetX = (1 - p) * 54 * slideDir;

  ctx.save();
  ctx.translate(offsetX, 0);
  ctx.globalAlpha = Math.min(1, sceneElapsed / 0.28);

  // Soft elevation shadow + warm ivory card
  ctx.save();
  ctx.shadowColor = "rgba(8, 5, 18, 0.34)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "rgba(255, 252, 246, 0.95)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.fill();
  ctx.restore();

  // Accent top bar inside card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.clip();
  ctx.fillStyle = theme.accent;
  ctx.fillRect(x, y, w, 9);
  ctx.restore();

  // Step number pill
  const numStr = `BAB ${String(chapter.index + 1).padStart(2, "0")}`;
  ctx.fillStyle = theme.bg[0];
  ctx.beginPath();
  ctx.roundRect(x + 28, y + 30, 96, 32, 16);
  ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.font = '700 13.5px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numStr, x + 76, y + 46.5);

  // Kinetic title
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#1f1729";
  ctx.font = '700 32px "Bricolage Grotesque", sans-serif';
  const titleLines = wrapTextLines(ctx, chapter.title, w - 56, 2);
  let cursorY = y + 76;
  for (const ln of titleLines) {
    ctx.fillText(ln, x + 28, cursorY);
    cursorY += 39;
  }

  // Animated accent underline
  const barW = Math.min(110, (w - 56) * p);
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(x + 28, cursorY + 4, barW, 5, 3);
  ctx.fill();
  cursorY += 22;

  // Main readable explanation lines
  ctx.fillStyle = "#362b42";
  ctx.font = '500 19px "Atkinson Hyperlegible Next Variable", sans-serif';
  const bodyLines = wrapTextLines(ctx, chapter.caption, w - 56, chapter.example ? 4 : 6);
  for (const ln of bodyLines) {
    ctx.fillText(ln, x + 28, cursorY);
    cursorY += 27;
  }

  // Keyword chips or Concrete Example callout
  if (chapter.example) {
    const exY = Math.min(y + h - 108, cursorY + 14);
    const exH = y + h - 22 - exY;
    if (exH >= 64) {
      ctx.fillStyle = theme.soft;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x + 26, exY, w - 52, exH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.bg[0];
      ctx.font = '700 13px "Bricolage Grotesque", sans-serif';
      ctx.fillText("CONTOH NYATA", x + 42, exY + 12);

      ctx.fillStyle = "#2b2036";
      ctx.font = '500 15.5px "Atkinson Hyperlegible Next Variable", sans-serif';
      const exLines = wrapTextLines(ctx, chapter.example, w - 84, 2);
      exLines.forEach((ln, i) => {
        ctx.fillText(ln, x + 42, exY + 32 + i * 21);
      });
    }
  } else {
    const chips = extractKeywordChips(chapter.title, chapter.caption);
    let cx = x + 28;
    const cy = y + h - 54;
    ctx.font = '700 14px "Atkinson Hyperlegible Next Variable", sans-serif';
    for (const chip of chips) {
      const cw = Math.min(168, ctx.measureText(chip).width + 28);
      if (cx + cw > x + w - 24) break;
      ctx.fillStyle = theme.soft;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, 32, 16);
      ctx.fill();
      ctx.fillStyle = theme.bg[0];
      ctx.textBaseline = "middle";
      ctx.fillText(chip, cx + 14, cy + 16.5);
      cx += cw + 10;
    }
  }

  ctx.restore();
}

function drawCreativeSceneToCanvas(
  ctx: CanvasRenderingContext2D,
  lesson: Lesson,
  chapter: VideoChapter,
  totalChapters: number,
  sceneElapsed: number,
  sceneDuration: number,
  totalElapsed: number,
) {
  const W = 1280;
  const theme = themeFor(chapter.motif);
  drawCreativeBackdrop(ctx, theme, totalElapsed, chapter.index * 2.1);

  const isIntro = chapter.index === 0 && sceneElapsed < 1.25;
  const layout = chapter.index % 3;

  if (isIntro) {
    // Dramatic full-frame kinetic title opening!
    const p = easeOutBack(Math.min(1, sceneElapsed / 0.65));
    drawMotifSpotlight(ctx, chapter.motif, theme, 640, 232, 0.88 * p, sceneElapsed, totalElapsed);

    ctx.save();
    ctx.globalAlpha = easeOutCubic(Math.min(1, sceneElapsed / 0.4));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const gradeText = `KELAS ${lesson.grade} ${lesson.grade <= 6 ? "SD" : "SMP"} · ${lesson.subject.toUpperCase()}`;
    ctx.fillStyle = theme.accent;
    ctx.font = '700 16px "Bricolage Grotesque", sans-serif';
    ctx.fillText(gradeText, 640, 418);

    ctx.fillStyle = "#ffffff";
    ctx.font = '700 44px "Bricolage Grotesque", sans-serif';
    const titleLines = wrapTextLines(ctx, lesson.name, 960, 2);
    titleLines.forEach((ln, i) => {
      ctx.fillText(ln, 640, 448 + i * 50);
    });
    ctx.restore();
  } else if (layout === 0) {
    // Spotlight Left + Editorial Story Card Right
    const effElapsed = chapter.index === 0 ? Math.max(0, sceneElapsed - 1.25) : sceneElapsed;
    drawMotifSpotlight(ctx, chapter.motif, theme, 354, 310, 1.04, effElapsed, totalElapsed);
    drawStoryCard(ctx, chapter, theme, 642, 84, 562, 456, effElapsed, 1);
  } else if (layout === 1) {
    // Editorial Story Card Left + Spotlight Right
    drawStoryCard(ctx, chapter, theme, 76, 84, 562, 456, sceneElapsed, -1);
    drawMotifSpotlight(ctx, chapter.motif, theme, 926, 310, 1.04, sceneElapsed, totalElapsed);
  } else {
    // Panoramic Centerpiece with kinetic headline ribbon + flanking keyword badges
    drawMotifSpotlight(ctx, chapter.motif, theme, 640, 326, 1.12, sceneElapsed, totalElapsed);

    const enter = easeOutCubic(Math.min(1, sceneElapsed / 0.48));
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.fillStyle = "rgba(255, 252, 246, 0.94)";
    ctx.beginPath();
    ctx.roundRect(220, 74, 840, 68, 22);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1f1729";
    ctx.font = '700 28px "Bricolage Grotesque", sans-serif';
    ctx.fillText(chapter.title.slice(0, 48), 640, 109);

    const chips = extractKeywordChips(chapter.title, chapter.caption);
    chips.forEach((chip, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side < 0 ? 104 : W - 284;
      const by = 220 + Math.floor(i / 2) * 86 + Math.sin(totalElapsed * 2 + i) * 6;
      ctx.fillStyle = "rgba(255, 252, 246, 0.92)";
      ctx.beginPath();
      ctx.roundRect(bx, by, 180, 46, 23);
      ctx.fill();
      ctx.fillStyle = theme.bg[0];
      ctx.font = '700 15.5px "Bricolage Grotesque", sans-serif';
      ctx.fillText(`✦ ${chip}`, bx + 90, by + 24);
    });
    ctx.restore();
  }

  // Top Cinema Header HUD
  ctx.save();
  ctx.fillStyle = "rgba(18, 12, 28, 0.42)";
  ctx.strokeStyle = "rgba(255, 245, 224, 0.25)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(76, 18, 412, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(96, 36, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffdf8";
  ctx.font = '700 14px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const gradeText = `Kelas ${lesson.grade} ${lesson.grade <= 6 ? "SD" : "SMP"}`;
  const badgeMeta = `${lesson.subject} · ${gradeText}`.slice(0, 38);
  ctx.fillText(`EDUABLE STUDIO · ${badgeMeta}`, 110, 36.5);

  // Right chapter progress pill
  const rightW = 204;
  const rightX = W - 76 - rightW;
  ctx.fillStyle = "rgba(18, 12, 28, 0.42)";
  ctx.beginPath();
  ctx.roundRect(rightX, 18, rightW, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fffdf8";
  ctx.font = '600 13.5px "Atkinson Hyperlegible Next Variable", sans-serif';
  ctx.fillText(`Adegan ${chapter.index + 1} / ${totalChapters}`, rightX + 16, 36.5);
  for (let d = 0; d < totalChapters; d++) {
    const dx = rightX + rightW - 18 - (totalChapters - 1 - d) * 12;
    ctx.fillStyle =
      d === chapter.index
        ? theme.accent
        : d < chapter.index
          ? "#9fe0b7"
          : "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(dx, 36, d === chapter.index ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Suppress unused warning for sceneDuration while keeping signature extensible
  void sceneDuration;
}

function drawSubtitleHud(
  ctx: CanvasRenderingContext2D,
  chapter: VideoChapter,
  sceneProgress: number,
  totalProgress: number,
) {
  const W = 1280;
  const theme = themeFor(chapter.motif);
  const subX = 96;
  const subY = 564;
  const subW = W - subX * 2;
  const subH = 84;

  ctx.save();
  ctx.fillStyle = "rgba(15, 10, 24, 0.90)";
  ctx.strokeStyle = "rgba(255, 232, 178, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(subX, subY, subW, subH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.font = '700 15px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`${chapter.index + 1}. ${chapter.title}`, subX + 22, subY + 10);

  // Karaoke-style progressive caption highlight synced to chapter narration
  ctx.font = '500 17.5px "Atkinson Hyperlegible Next Variable", sans-serif';
  const lines = wrapTextLines(ctx, chapter.caption, subW - 44, 2);
  const totalWords = lines.reduce((acc, l) => acc + l.split(/\s+/).filter(Boolean).length, 0);
  const activeWordIdx = Math.min(
    totalWords,
    Math.floor(Math.max(0, Math.min(1, sceneProgress)) * (totalWords + 1)),
  );

  let wordCursor = 0;
  lines.forEach((ln, lineIdx) => {
    const words = ln.split(/\s+/).filter(Boolean);
    let wx = subX + 22;
    const wy = subY + 32 + lineIdx * 22;
    for (const w of words) {
      const spoken = wordCursor <= activeWordIdx;
      const isCurrent = wordCursor === activeWordIdx;
      ctx.fillStyle = spoken ? "#ffffff" : "rgba(255, 253, 248, 0.62)";
      ctx.fillText(w, wx, wy);
      const ww = ctx.measureText(w).width;
      if (isCurrent) {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(wx, wy + 19, ww, 2);
      }
      wx += ww + ctx.measureText(" ").width;
      wordCursor += 1;
    }
  });

  // Smooth bottom progress ribbon
  const pct = Math.min(1, Math.max(0, totalProgress));
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  ctx.fillRect(subX + 18, subY + subH - 6, subW - 36, 3.5);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(subX + 18, subY + subH - 6, (subW - 36) * pct, 3.5);
  ctx.restore();
}

export async function generateLessonVideo({
  cacheKey,
  lesson,
  topic,
  materialId,
  speechRate = 1,
  forceRegenerate = false,
  onProgress,
  signal,
}: {
  cacheKey: string;
  lesson: Lesson;
  topic: Topic | null;
  materialId?: number;
  speechRate?: number;
  forceRegenerate?: boolean;
  onProgress?: (p: VideoRenderProgress) => void;
  signal?: AbortSignal;
}): Promise<GeneratedLessonVideo> {
  void topic;
  if (!forceRegenerate) {
    const hit = videoCache.get(cacheKey);
    if (hit) return hit;
  }

  if (typeof MediaRecorder === "undefined") {
    throw new Error("Peramban ini belum mendukung perekaman video MediaRecorder.");
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Peramban ini belum mendukung pemrosesan audio Web Audio API.");
  }

  const audioCtx = new AudioCtx();
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    await audioCtx.close().catch(() => {});
    throw new Error("Gagal menyiapkan kanvas render video HD.");
  }

  const currBuf = document.createElement("canvas");
  currBuf.width = 1280;
  currBuf.height = 720;
  const prevBuf = document.createElement("canvas");
  prevBuf.width = 1280;
  prevBuf.height = 720;
  const cCurr = currBuf.getContext("2d")!;
  const cPrev = prevBuf.getContext("2d")!;

  try {
    if (audioCtx.state === "suspended") {
      await audioCtx.resume().catch(() => {});
    }

    const rate = Math.min(1.5, Math.max(0.65, speechRate || 1));
    const allFramesText = lesson.frames.map((f) => `${f.title} ${f.caption}`).join(" ");
    const lessonMotif = pickLessonMotif(lesson.name, lesson.subject, allFramesText);

    // Resolve voice using the EXACT same pipeline as quiz questions ("Bacakan soal")!
    const buffers: Array<AudioBuffer | null> = [];
    let usesSyncedSpeech = false;

    for (let i = 0; i < lesson.frames.length; i++) {
      if (signal?.aborted) throw new DOMException("Dibatalkan", "AbortError");
      onProgress?.({
        phase: `Menyelaraskan suara narasi adegan ${i + 1}/${lesson.frames.length}…`,
        percent: Math.round((i / lesson.frames.length) * 26),
      });

      let decoded: AudioBuffer | null = null;
      try {
        const src = await withTimeout(
          resolveQuestionNarration(
            lesson.frames[i].caption,
            rate,
            materialId,
            materialId == null,
          ),
          4500,
        );
        if (src.kind === "speech") {
          // Browser has the exact female Indonesian SpeechSynthesis voice used in quiz questions!
          usesSyncedSpeech = true;
        } else if (src.kind === "audio" && src.url) {
          try {
            const resp = await withTimeout(fetch(src.url), 3500);
            if (resp.ok) {
              const arr = await resp.arrayBuffer();
              if (arr.byteLength) {
                decoded = await audioCtx.decodeAudioData(arr.slice(0));
              }
            }
          } finally {
            releaseNarrationSource(src);
          }
        }
      } catch {
        // Fallback to clean studio pacing if audio resolution fails
      }
      buffers.push(decoded);
    }

    const hasEmbeddedAudio = buffers.some((b) => b !== null);
    const narrationMode: "embedded" | "synced-speech" =
      hasEmbeddedAudio && !usesSyncedSpeech ? "embedded" : "synced-speech";

    const chapters: VideoChapter[] = [];
    let cursor = 0;
    const civicFamily = new Set<MotifId>([
      "garuda",
      "sila1",
      "sila2",
      "sila3",
      "sila4",
      "sila5",
      "bendera",
      "peta",
      "rumah",
      "sejarah",
    ]);
    for (let i = 0; i < lesson.frames.length; i++) {
      const f = lesson.frames[i];
      const buf = buffers[i];
      const titleHit = matchMotif(f.title, lesson.subject);
      const fullHit = titleHit || matchMotif(`${f.title} ${f.caption}`, lesson.subject);
      // Keep Garuda/Pancasila anchored to civic & Sila 1-5 motifs; other subjects switch smoothly by scene title
      const sceneMotif: MotifId =
        civicFamily.has(lessonMotif)
          ? fullHit && civicFamily.has(fullHit)
            ? fullHit
            : lessonMotif
          : titleHit || lessonMotif;

      const wordCount = f.caption.trim().split(/\s+/).filter(Boolean).length;
      const speechEstSec = Math.max(3.2, Math.min(8.2, wordCount / 2.65 + 1.1)) / rate;
      const introBonus = i === 0 ? 1.1 : 0;
      const dur =
        narrationMode === "embedded" && buf
          ? Math.max(0.78, buf.duration + 0.32)
          : Math.max(2.6, speechEstSec + introBonus);

      chapters.push({
        index: i,
        title: f.title,
        caption: f.caption,
        example: f.example,
        motif: sceneMotif,
        startSec: Number(cursor.toFixed(3)),
        endSec: Number((cursor + dur).toFixed(3)),
      });
      cursor += dur;
    }
    const totalDuration = Math.max(1.2, cursor);

    // Paint initial opening frame before capturing stream so frame 0 is vivid & crisp
    drawCreativeSceneToCanvas(cCurr, lesson, chapters[0], chapters.length, 0, chapters[0].endSec, 0);
    ctx.drawImage(currBuf, 0, 0);
    drawSubtitleHud(ctx, chapters[0], 0, 0);

    const videoStream = canvas.captureStream(30);
    const audioDest = audioCtx.createMediaStreamDestination();
    const combinedStream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioDest.stream.getAudioTracks(),
    ]);

    const { mimeType, extension } = pickSupportedMimeType();
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 2_800_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const startAtAudioTime = audioCtx.currentTime + 0.06;
    const activeSources: AudioBufferSourceNode[] = [];
    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i];
      const buf = buffers[i];
      const chDur = Math.max(0.5, ch.endSec - ch.startSec);
      scheduleSceneAudioBed(
        audioCtx,
        audioDest,
        startAtAudioTime + ch.startSec,
        chDur,
        i,
        narrationMode === "synced-speech",
      );
      if (narrationMode === "embedded" && buf) {
        const src = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        src.buffer = buf;
        gain.gain.value = 0.96;
        src.connect(gain);
        gain.connect(audioDest);
        src.start(startAtAudioTime + ch.startSec + 0.12);
        activeSources.push(src);
      }
    }

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      let rafId = 0;
      let intervalId = 0;
      let finished = false;
      const wallStart = performance.now() + 60;

      const cleanupTimers = () => {
        if (rafId) cancelAnimationFrame(rafId);
        if (intervalId) window.clearInterval(intervalId);
      };

      const abortHandler = () => {
        if (finished) return;
        finished = true;
        cleanupTimers();
        for (const s of activeSources) {
          try {
            s.stop();
          } catch {}
        }
        if (recorder.state !== "inactive") {
          try {
            recorder.stop();
          } catch {}
        }
        reject(new DOMException("Dibatalkan", "AbortError"));
      };

      signal?.addEventListener("abort", abortHandler, { once: true });

      recorder.onerror = () => {
        if (finished) return;
        finished = true;
        cleanupTimers();
        signal?.removeEventListener("abort", abortHandler);
        reject(new Error("Perekaman video terhenti karena gangguan media."));
      };

      recorder.onstop = () => {
        signal?.removeEventListener("abort", abortHandler);
        if (signal?.aborted) return;
        const out = new Blob(chunks, { type: mimeType });
        if (!out.size) {
          reject(new Error("Hasil render video kosong."));
          return;
        }
        resolve(out);
      };

      const renderTick = () => {
        if (finished) return;
        const audioElapsed = audioCtx.currentTime - startAtAudioTime;
        const wallElapsed = (performance.now() - wallStart) / 1000;
        const elapsed = Math.max(
          0,
          audioCtx.state === "running" ? audioElapsed : wallElapsed,
        );

        let activeChapter = chapters[chapters.length - 1];
        for (const ch of chapters) {
          if (elapsed < ch.endSec) {
            activeChapter = ch;
            break;
          }
        }
        const sceneElapsed = Math.max(0, elapsed - activeChapter.startSec);
        const sceneDuration = Math.max(0.25, activeChapter.endSec - activeChapter.startSec);
        const fadeDur = 0.42;

        drawCreativeSceneToCanvas(
          cCurr,
          lesson,
          activeChapter,
          chapters.length,
          sceneElapsed,
          sceneDuration,
          elapsed,
        );

        if (activeChapter.index > 0 && sceneElapsed < fadeDur) {
          const prevCh = chapters[activeChapter.index - 1];
          const prevDur = Math.max(0.25, prevCh.endSec - prevCh.startSec);
          drawCreativeSceneToCanvas(
            cPrev,
            lesson,
            prevCh,
            chapters.length,
            prevDur,
            prevDur,
            elapsed,
          );
          const alpha = easeOutCubic(sceneElapsed / fadeDur);
          ctx.globalAlpha = 1;
          ctx.drawImage(prevBuf, 0, 0);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.drawImage(currBuf, 0, 0);
          ctx.restore();
        } else {
          ctx.globalAlpha = 1;
          ctx.drawImage(currBuf, 0, 0);
        }

        drawSubtitleHud(
          ctx,
          activeChapter,
          sceneElapsed / sceneDuration,
          elapsed / totalDuration,
        );

        const pct = Math.min(99, 26 + Math.round((elapsed / totalDuration) * 73));
        onProgress?.({
          phase: `Merender video kreatif HD · Adegan ${activeChapter.index + 1}/${chapters.length}…`,
          percent: pct,
        });

        if (elapsed >= totalDuration) {
          finished = true;
          cleanupTimers();
          onProgress?.({ phase: "Menyusun berkas video & takarir…", percent: 100 });
          if (recorder.state !== "inactive") {
            recorder.stop();
          }
        }
      };

      recorder.start(180);
      const loop = () => {
        renderTick();
        if (!finished) rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      intervalId = window.setInterval(renderTick, 34);
    });

    const videoBlob = await blobPromise;
    combinedStream.getTracks().forEach((t) => t.stop());
    videoStream.getTracks().forEach((t) => t.stop());

    const videoUrl = URL.createObjectURL(videoBlob);
    const vttUrl = buildWebVttBlobUrl(chapters);
    const result: GeneratedLessonVideo = {
      videoUrl,
      vttUrl,
      mimeType,
      extension,
      filename: `eduable-video-${slugify(lesson.name)}.${extension}`,
      durationSec: totalDuration,
      chapters,
      narrationMode,
      motif: lessonMotif,
      source: "studio",
    };
    videoCache.set(cacheKey, result);
    return result;
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
