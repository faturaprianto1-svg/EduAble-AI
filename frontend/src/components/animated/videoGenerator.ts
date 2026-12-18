import { sceneText, spokenScene } from "./spokenCaption";
import { localVoiceUrl } from "../../services/offlineNarration";
import {
  exampleRecording,
  releaseNarrationSource,
  resolveQuestionNarration,
} from "../../services/questionNarration";
import { canonicalLessons, type Lesson, type Topic } from "./lessons";
import { motifFor, paintFilm, phrases } from "./film";
import { pickLessonMotif, type MotifId } from "./videoMotifs";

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
  source: "studio" | "gemini-omni" | "catalog";
  interactionId?: string;
};

export type VideoRenderProgress = {
  phase: string;
  percent: number;
};

const videoCache = new Map<string, GeneratedLessonVideo>();

export function getCachedLessonVideo(
  cacheKey: string,
): GeneratedLessonVideo | null {
  return videoCache.get(cacheKey) || null;
}

export function setCachedLessonVideo(
  cacheKey: string,
  video: GeneratedLessonVideo,
) {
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
    const cues = phrases(sceneText(ch));
    const span = (ch.endSec - ch.startSec) / cues.length;
    cues.forEach((cue, i) => {
      lines.push(
        `${formatVttTime(ch.startSec + i * span)} --> ${formatVttTime(ch.startSec + (i + 1) * span)}`,
      );
      lines.push(cue.replaceAll("&", "&amp;").replaceAll("<", "&lt;"), "");
    });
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

function pickSupportedMimeType(): {
  mimeType: string;
  extension: "webm" | "mp4";
} {
  const candidates: Array<{ mimeType: string; extension: "webm" | "mp4" }> = [
    // Prefer VP8 on devices that must record in software.
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
  ];
  if (
    typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
  ) {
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

let catalogTimes: Promise<Record<string, number[]>> | undefined;

export async function publishedFilm(
  lesson: Lesson,
  topic: Topic | null,
): Promise<GeneratedLessonVideo | null> {
  const id = topic ? canonicalLessons[topic][1] : lesson.filmId;
  if (!id) return null;
  catalogTimes ??= fetch("/films/times.json")
    .then(async (response) => {
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("json")
      )
        return {};
      return response.json();
    })
    .catch(() => {
      catalogTimes = undefined;
      return {};
    });
  const times = (await catalogTimes)[id];
  if (!times || times.length !== lesson.frames.length + 1) return null;
  const chapters = lesson.frames.map((frame, index) => ({
    ...frame,
    index,
    motif: motifFor(lesson, index),
    startSec: times[index],
    endSec: times[index + 1],
  }));
  return {
    videoUrl: `/films/${id}.mp4`,
    vttUrl: buildWebVttBlobUrl(chapters),
    mimeType: "video/mp4",
    extension: "mp4",
    filename: `eduable-video-kelas-${lesson.grade}-${slugify(lesson.name)}.mp4`,
    durationSec: times.at(-1)!,
    chapters,
    narrationMode: "embedded",
    motif: chapters[0].motif,
    source: "catalog",
  };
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
      gain.gain.setValueAtTime(
        0.011,
        Math.max(when + 0.4, when + durationSec - 0.35),
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);
      pad.connect(gain);
      gain.connect(destination);
      pad.start(when);
      pad.stop(when + durationSec + 0.04);
    }
  }
}

export async function generateLessonVideo({
  cacheKey,
  lesson,
  topic,
  materialId,
  film,
  speechRate = 1,
  forceRegenerate = false,
  onProgress,
  signal,
}: {
  cacheKey: string;
  lesson: Lesson;
  topic: Topic | null;
  materialId?: number;
  film?: GeneratedLessonVideo | null;
  speechRate?: number;
  forceRegenerate?: boolean;
  onProgress?: (p: VideoRenderProgress) => void;
  signal?: AbortSignal;
}): Promise<GeneratedLessonVideo> {
  if (!forceRegenerate) {
    const hit = videoCache.get(cacheKey);
    if (hit) return hit;
  }

  if (typeof MediaRecorder === "undefined") {
    throw new Error(
      "Peramban ini belum mendukung perekaman video MediaRecorder.",
    );
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error(
      "Peramban ini belum mendukung pemrosesan audio Web Audio API.",
    );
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
  let combinedStream: MediaStream | undefined;

  try {
    if (audioCtx.state === "suspended") {
      await audioCtx.resume().catch(() => {});
    }

    const rate = Math.min(1.5, Math.max(0.65, speechRate || 1));
    const allFramesText = lesson.frames
      .map((f) => `${f.title} ${f.caption}`)
      .join(" ");
    const lessonMotif = pickLessonMotif(
      lesson.name,
      lesson.subject,
      allFramesText,
    );

    // Reuse the entire original soundtrack, including its scene pauses.
    // Teacher-authored lessons without a film still use per-scene synthesis.
    let soundtrack: AudioBuffer | undefined;
    const buffers: AudioBuffer[] = [];
    let usesSyncedSpeech = false;
    async function decode(url: string) {
      try {
        const response = await withTimeout(fetch(url), 4500);
        if (!response.ok) throw Error("Rekaman tidak tersedia.");
        return await audioCtx.decodeAudioData(await response.arrayBuffer());
      } finally {
        releaseNarrationSource({ kind: "audio", url });
      }
    }
    const chapters: VideoChapter[] = [];
    let cursor = 0;
    if (film) {
      onProgress?.({ phase: "Menyiapkan narasi Indonesia…", percent: 10 });
      const response = await fetch(film.videoUrl, { signal });
      if (!response.ok) throw Error("Rekaman tidak tersedia.");
      soundtrack = await audioCtx.decodeAudioData(await response.arrayBuffer());
      chapters.push(...film.chapters);
      cursor = film.durationSec;
    } else {
      for (let i = 0; i < lesson.frames.length; i++) {
        if (signal?.aborted) throw new DOMException("Dibatalkan", "AbortError");
        onProgress?.({
          phase: `Menyelaraskan suara narasi adegan ${i + 1}/${lesson.frames.length}…`,
          percent: Math.round((i / lesson.frames.length) * 26),
        });
        const text = spokenScene(lesson.frames[i]);
        let decoded: AudioBuffer | undefined;
        try {
          const src = await withTimeout(
            resolveQuestionNarration(
              text,
              rate,
              materialId,
              materialId == null || !navigator.onLine,
            ),
            4500,
          );
          if (src.kind === "audio") decoded = await decode(src.url);
          else usesSyncedSpeech = true;
        } catch {
          // If a remote or local recording failed, try the offline voice below.
        }
        if (!decoded) {
          const sample = exampleRecording(text);
          if (sample) decoded = await decode(sample).catch(() => undefined);
          decoded ??= await decode(await localVoiceUrl(text));
        }
        buffers.push(decoded);
      }

      for (let i = 0; i < lesson.frames.length; i++) {
        const f = lesson.frames[i];
        const buf = buffers[i];
        const sceneMotif = motifFor(lesson, i);

        const wordCount = spokenScene(f)
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;
        const speechEstSec = Math.max(3.2, wordCount / 2.45 + 1.1) / rate;
        const introBonus = i === 0 ? 1.1 : 0;
        const dur = Math.max(
          buf.duration + 0.4,
          usesSyncedSpeech ? speechEstSec + introBonus : 0,
        );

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
    }
    const narrationMode = usesSyncedSpeech ? "synced-speech" : "embedded";
    const totalDuration = Math.max(1.2, cursor);

    // Paint initial opening frame before capturing stream so frame 0 is vivid & crisp
    paintFilm(ctx, lesson, topic, 0, 0);

    const videoStream = canvas.captureStream(30);
    const audioDest = audioCtx.createMediaStreamDestination();
    combinedStream = new MediaStream([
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
    if (soundtrack) {
      const src = audioCtx.createBufferSource();
      src.buffer = soundtrack;
      src.connect(audioDest);
      src.start(startAtAudioTime);
      activeSources.push(src);
    } else {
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

      // The interval keeps the recording going in background tabs. Avoid
      // drawing a second frame when the animation callback has just run.
      let paintedAt = -Infinity;
      const renderTick = () => {
        const now = performance.now();
        if (finished || now - paintedAt < 30) return;
        paintedAt = now;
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
        const sceneDuration = Math.max(
          0.25,
          activeChapter.endSec - activeChapter.startSec,
        );
        const fadeDur = 0.2;

        paintFilm(
          cCurr,
          lesson,
          topic,
          activeChapter.index,
          sceneElapsed / sceneDuration,
        );

        if (activeChapter.index > 0 && sceneElapsed < fadeDur) {
          paintFilm(cPrev, lesson, topic, activeChapter.index - 1, 1);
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

        const pct = Math.min(
          99,
          26 + Math.round((elapsed / totalDuration) * 73),
        );
        onProgress?.({
          phase: `Merender video kreatif HD · Adegan ${activeChapter.index + 1}/${chapters.length}…`,
          percent: pct,
        });

        if (elapsed >= totalDuration) {
          finished = true;
          cleanupTimers();
          onProgress?.({
            phase: "Menyusun berkas video & takarir…",
            percent: 100,
          });
          if (recorder.state !== "inactive") {
            recorder.stop();
          }
        }
      };

      recorder.start(180);
      renderTick();
      const track =
        videoStream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
      track.requestFrame?.();
      const loop = () => {
        renderTick();
        if (!finished) rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      intervalId = window.setInterval(renderTick, 34);
    });

    const videoBlob = await blobPromise;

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
    combinedStream?.getTracks().forEach((track) => track.stop());
    await audioCtx.close().catch(() => {});
  }
}
