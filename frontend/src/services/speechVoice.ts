const FEMALE_VOICE_RE =
  /gadis|damayanti|google bahasa indonesia|putri|sari|indira|female|perempuan|wanita|wavenet-a|wavenet-d|standard-a|standard-d|neural2-a/i;
const MALE_VOICE_RE =
  /ardi|\bmale\b|pria|laki|bapak|wavenet-b|wavenet-c|standard-b|standard-c/i;

export const DEFAULT_FEMALE_TTS_VOICE = "af_heart";

export interface CaptionSegment {
  start: number;
  end: number;
  text: string;
}

export function isDemoRecording(url?: string | null): boolean {
  return Boolean(url && /^\/rekaman-\d+\.wav$/i.test(url.trim()));
}

export function parseCaptionSegments(
  caption?: string | null,
): CaptionSegment[] {
  const raw = String(caption || "").trim();
  if (!raw) return [];
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const parsed: CaptionSegment[] = [];
  for (const line of lines) {
    const match = line.match(/^\[([\d.]+)-([\d.]+)\]\s*(.+)$/);
    if (match) {
      parsed.push({
        start: Number(match[1]),
        end: Number(match[2]),
        text: match[3].trim(),
      });
    }
  }
  if (parsed.length) return parsed;
  return [{ start: 0, end: 1, text: raw }];
}

export function loadSpeechVoices(
  timeoutMs = 350,
): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return Promise.resolve([]);
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener("voiceschanged", finish);
      clearTimeout(timer);
      resolve(window.speechSynthesis.getVoices());
    };
    const timer = window.setTimeout(finish, timeoutMs);
    window.speechSynthesis.addEventListener("voiceschanged", finish);
  });
}

export function pickFemaleIndonesianVoice(
  voices: SpeechSynthesisVoice[] = typeof window !== "undefined" &&
  window.speechSynthesis
    ? window.speechSynthesis.getVoices()
    : [],
): SpeechSynthesisVoice | null {
  const indonesian = voices.filter((v) =>
    v.lang.toLowerCase().startsWith("id"),
  );
  if (!indonesian.length) return null;

  const explicitFemale = indonesian.find(
    (v) => FEMALE_VOICE_RE.test(v.name) && !MALE_VOICE_RE.test(v.name),
  );
  if (explicitFemale) return explicitFemale;

  const nonMale = indonesian.find((v) => !MALE_VOICE_RE.test(v.name));
  if (nonMale) return nonMale;

  return null;
}

export function createFemaleUtterance(
  text: string,
  rate: number,
  voice: SpeechSynthesisVoice | null,
): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang || "id-ID";
  utterance.rate = rate;
  utterance.pitch = 1;
  if (voice) utterance.voice = voice;
  return utterance;
}

export function splitSpeechSegments(rawText: string): string[] {
  const cleaned = String(rawText || "").trim();
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const result: string[] = [];
  for (const part of rawParts) {
    if (part.length <= 220) {
      result.push(part);
      continue;
    }
    const words = part.split(/\s+/);
    let chunk = "";
    for (const w of words) {
      if (chunk && chunk.length + 1 + w.length > 200) {
        result.push(chunk);
        chunk = w;
      } else {
        chunk = chunk ? `${chunk} ${w}` : w;
      }
    }
    if (chunk) result.push(chunk);
  }
  return result.length ? result : [cleaned];
}

export function isCanceledSpeechError(event: Event): boolean {
  const errCode = (event as Event & { error?: string }).error;
  return errCode === "canceled" || errCode === "interrupted";
}
