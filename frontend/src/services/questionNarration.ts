import { localVoiceUrl } from "./offlineNarration";
import { api, blobURL } from "./api";
import samples from "./sampleAudio.json" with { type: "json" };
import {
  DEFAULT_FEMALE_TTS_VOICE,
  loadSpeechVoices,
  pickFemaleIndonesianVoice,
} from "./speechVoice";

export type NarrationSource =
  | { kind: "speech"; voice: SpeechSynthesisVoice | null }
  | { kind: "audio"; url: string };

export function releaseNarrationSource(source: NarrationSource | null) {
  if (source?.kind === "audio" && source.url.startsWith("blob:"))
    URL.revokeObjectURL(source.url);
}

export function exampleRecording(text: string): string | undefined {
  return (samples as Record<string, string>)[text];
}

export async function resolveQuestionNarration(
  text: string,
  speed: number,
  materialId?: number,
  browserOnly = false,
): Promise<NarrationSource> {
  if (!browserOnly) {
    const data = await api("/tts/synthesize", "POST", {
      text,
      material_id: materialId,
      speed,
      voice: DEFAULT_FEMALE_TTS_VOICE,
      lang_code: "id-ID",
    });
    if (data.provider !== "browser")
      return { kind: "audio", url: await blobURL(data.audio_url) };
  }

  const voice = pickFemaleIndonesianVoice(await loadSpeechVoices());
  const example = exampleRecording(text);
  if (!voice)
    return { kind: "audio", url: example || (await localVoiceUrl(text)) };
  if (!window.speechSynthesis)
    throw Error("Pembaca suara perangkat belum tersedia.");
  return { kind: "speech", voice };
}
