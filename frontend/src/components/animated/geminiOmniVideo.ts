import type { Lesson } from "./lessons";
import {
  buildWebVttBlobUrl,
  type GeneratedLessonVideo,
  type VideoChapter,
  type VideoRenderProgress,
} from "./videoGenerator";
import { pickLessonMotif } from "./videoMotifs";

const GEMINI_KEY_STORAGE = "eduable.gemini_api_key";
const INTERACTIONS_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

export function getSavedGeminiKey(): string {
  try {
    return sessionStorage.getItem(GEMINI_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function saveGeminiKey(key: string) {
  try {
    const trimmed = key.trim();
    if (trimmed) sessionStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    else sessionStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {}
}

export function buildEducationalOmniPrompt(lesson: Lesson): string {
  const scenes = lesson.frames
    .slice(0, 4)
    .map((f, i) => `Scene ${i + 1} (${f.title}): ${f.caption}`)
    .join(" ");
  const gradeLabel = `Kelas ${lesson.grade} ${lesson.grade <= 6 ? "SD" : "SMP"}`;
  return (
    `Warm editorial 2D/3D educational explainer video for ${gradeLabel} (${lesson.subject}) ` +
    `about "${lesson.name}". Clear visual storytelling for inclusive students, gentle camera movement, ` +
    `soft cream and botanical pastel classroom palette, friendly Indonesian narration or clear ambient sound effects. ` +
    `Story flow: ${scenes}`
  );
}

function base64ToBlob(b64: string, mimeType: string): Blob {
  const clean = b64.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function extractVideoPart(payload: Record<string, unknown>): {
  data?: string;
  uri?: string;
  mimeType: string;
} | null {
  const steps = Array.isArray(payload.steps) ? payload.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i] as Record<string, unknown>;
    if (step?.type && step.type !== "model_output") continue;
    const content = Array.isArray(step?.content) ? step.content : [];
    for (const part of content) {
      const p = part as Record<string, unknown>;
      if (p?.type === "video" && (typeof p.data === "string" || typeof p.uri === "string")) {
        return {
          data: typeof p.data === "string" ? p.data : undefined,
          uri: typeof p.uri === "string" ? p.uri : undefined,
          mimeType: typeof p.mime_type === "string" ? p.mime_type : "video/mp4",
        };
      }
    }
  }

  const outputs = Array.isArray(payload.outputs) ? payload.outputs : [];
  for (const item of outputs) {
    const p = item as Record<string, unknown>;
    if (p?.type === "video" && (typeof p.data === "string" || typeof p.uri === "string")) {
      return {
        data: typeof p.data === "string" ? p.data : undefined,
        uri: typeof p.uri === "string" ? p.uri : undefined,
        mimeType: typeof p.mime_type === "string" ? p.mime_type : "video/mp4",
      };
    }
  }

  const sdkOut = payload.output_video as Record<string, unknown> | undefined;
  if (sdkOut && (typeof sdkOut.data === "string" || typeof sdkOut.uri === "string")) {
    return {
      data: typeof sdkOut.data === "string" ? sdkOut.data : undefined,
      uri: typeof sdkOut.uri === "string" ? sdkOut.uri : undefined,
      mimeType: typeof sdkOut.mime_type === "string" ? sdkOut.mime_type : "video/mp4",
    };
  }
  return null;
}

export async function generateGeminiOmniVideo({
  apiKey,
  lesson,
  prompt,
  aspectRatio = "16:9",
  previousInteractionId,
  onProgress,
  signal,
}: {
  apiKey: string;
  lesson: Lesson;
  prompt: string;
  aspectRatio?: "16:9" | "9:16";
  previousInteractionId?: string;
  onProgress?: (p: VideoRenderProgress) => void;
  signal?: AbortSignal;
}): Promise<GeneratedLessonVideo> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error("Masukkan Gemini API Key terlebih dahulu untuk memakai Gemini Omni Studio.");
  }

  onProgress?.({
    phase: "Mengirim instruksi video ke Gemini Omni 1.2 Flash…",
    percent: 15,
  });

  const body: Record<string, unknown> = {
    model: "gemini-omni-1.2-flash",
    input: prompt.trim() || buildEducationalOmniPrompt(lesson),
    response_format: {
      type: "video",
      aspect_ratio: aspectRatio,
    },
  };
  if (previousInteractionId) {
    body.previous_interaction_id = previousInteractionId;
  }

  const createResp = await fetch(INTERACTIONS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": cleanKey,
    },
    body: JSON.stringify(body),
    signal,
  });

  const rawJson = (await createResp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!createResp.ok) {
    const errObj = rawJson.error as Record<string, unknown> | undefined;
    const msg =
      (typeof errObj?.message === "string" && errObj.message) ||
      `Permintaan Gemini Omni ditolak (HTTP ${createResp.status}). Periksa API key atau kuota.`;
    throw new Error(msg);
  }

  let interaction = rawJson;
  const interactionId = typeof interaction.id === "string" ? interaction.id : undefined;

  let attempts = 0;
  while (
    interaction.status &&
    interaction.status !== "completed" &&
    interaction.status !== "failed" &&
    interaction.status !== "cancelled" &&
    attempts < 60
  ) {
    if (!interactionId) break;
    attempts += 1;
    onProgress?.({
      phase: `Gemini Omni sedang merender video AI (${attempts * 3} dtk)…`,
      percent: Math.min(90, 20 + attempts * 4),
    });
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(resolve, 3000);
      signal?.addEventListener(
        "abort",
        () => {
          window.clearTimeout(timer);
          reject(new DOMException("Dibatalkan", "AbortError"));
        },
        { once: true },
      );
    });

    const pollResp = await fetch(`${INTERACTIONS_ENDPOINT}/${encodeURIComponent(interactionId)}`, {
      headers: { "x-goog-api-key": cleanKey },
      signal,
    });
    if (!pollResp.ok) {
      throw new Error(`Gagal memeriksa status render Gemini Omni (HTTP ${pollResp.status}).`);
    }
    interaction = (await pollResp.json()) as Record<string, unknown>;
  }

  if (interaction.status === "failed") {
    throw new Error("Pembuatan video Gemini Omni gagal diproses. Coba sederhanakan deskripsi adegan.");
  }

  const part = extractVideoPart(interaction);
  if (!part) {
    throw new Error("Respons Gemini Omni selesai, tetapi data berkas video tidak ditemukan.");
  }

  onProgress?.({ phase: "Mengunduh hasil video MP4…", percent: 95 });
  let blob: Blob;
  if (part.data) {
    blob = base64ToBlob(part.data, part.mimeType);
  } else if (part.uri) {
    const mediaResp = await fetch(part.uri, {
      headers: { "x-goog-api-key": cleanKey },
      signal,
    });
    if (!mediaResp.ok) {
      throw new Error(`Gagal mengunduh berkas video AI (HTTP ${mediaResp.status}).`);
    }
    blob = await mediaResp.blob();
  } else {
    throw new Error("Format berkas video tidak dikenali.");
  }

  const estTotal = Math.max(8, lesson.frames.length * 2.5);
  const perScene = estTotal / Math.max(1, lesson.frames.length);
  const lessonMotif = pickLessonMotif(
    lesson.name,
    lesson.subject,
    lesson.frames.map((f) => `${f.title} ${f.caption}`).join(" "),
  );
  const chapters: VideoChapter[] = lesson.frames.map((f, idx) => ({
    index: idx,
    title: f.title,
    caption: f.caption,
    example: f.example,
    motif: lessonMotif,
    startSec: Number((idx * perScene).toFixed(2)),
    endSec: Number(((idx + 1) * perScene).toFixed(2)),
  }));

  const slug =
    lesson.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 42) || "modul";

  return {
    videoUrl: URL.createObjectURL(blob),
    vttUrl: buildWebVttBlobUrl(chapters),
    mimeType: part.mimeType || "video/mp4",
    extension: "mp4",
    filename: `eduable-gemini-omni-${slug}.mp4`,
    durationSec: estTotal,
    chapters,
    narrationMode: "embedded",
    motif: lessonMotif,
    source: "gemini-omni",
    interactionId,
  };
}
