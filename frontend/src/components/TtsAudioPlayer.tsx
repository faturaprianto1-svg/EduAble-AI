import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, AudioLines } from "lucide-react";
import samples from "../services/sampleAudio.json";
import { api, blobURL } from "../services/api";
import {
  DEFAULT_FEMALE_TTS_VOICE,
  createFemaleUtterance,
  loadSpeechVoices,
  parseCaptionSegments,
  pickFemaleIndonesianVoice,
} from "../services/speechVoice";
import { usePrefs } from "../context/AccessibilityContext";
import { Notice } from "./ui";

export function TtsAudioPlayer({
  text,
  label = "Dengarkan materi",
  mid,
  compact = false,
}: {
  text: string;
  label?: string;
  mid?: number;
  compact?: boolean;
}) {
  const { p, save } = usePrefs(),
    [state, set] = useState("idle"),
    [err, error] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null),
    speech = useRef<SpeechSynthesisUtterance | null>(null),
    url = useRef(""),
    generation = useRef(0);
  function stop() {
    generation.current++;
    if (audio.current) {
      audio.current.pause();
      audio.current = null;
    }
    if (speech.current) {
      speech.current.onend = null;
      speech.current.onerror = null;
      window.speechSynthesis?.cancel();
      speech.current = null;
    }
    if (url.current) {
      URL.revokeObjectURL(url.current);
      url.current = "";
    }
  }
  useEffect(() => {
    stop();
    set("idle");
    error("");
    return stop;
  }, [text, p.speech_rate]);
  function browserPlay(voice: SpeechSynthesisVoice | null) {
    if (!window.speechSynthesis)
      throw Error("Pembaca suara perangkat belum tersedia.");
    const utterance = createFemaleUtterance(text, p.speech_rate, voice);
    speech.current = utterance;
    utterance.onend = () => set("idle");
    utterance.onerror = () => {
      set("idle");
      error(
        "Suara gagal diputar. Periksa suara Bahasa Indonesia pada perangkat.",
      );
    };
    window.speechSynthesis.speak(utterance);
    set("playing");
  }
  async function play(restart = false) {
    error("");
    try {
      if (!restart && state === "playing") {
        if (audio.current) audio.current.pause();
        else window.speechSynthesis.pause();
        set("paused");
        return;
      }
      if (!restart && state === "paused") {
        if (audio.current) await audio.current.play();
        else window.speechSynthesis.resume();
        set("playing");
        return;
      }
      stop();
      const ticket = generation.current;
      set("loading");
      const data = await api("/tts/synthesize", "POST", {
        text,
        material_id: mid,
        speed: p.speech_rate,
        voice: DEFAULT_FEMALE_TTS_VOICE,
        lang_code: "id-ID",
      });
      if (ticket !== generation.current) return;
      const example = (samples as Record<string, string>)[text];
      if (data.provider === "browser") {
        const voices = await loadSpeechVoices();
        if (ticket !== generation.current) return;
        const femaleVoice = pickFemaleIndonesianVoice(voices);
        if (!femaleVoice && example) {
          const el = new Audio(example);
          audio.current = el;
          el.playbackRate = p.speech_rate;
          el.onended = () => set("idle");
          await el.play();
          set("playing");
        } else {
          browserPlay(femaleVoice);
        }
      } else {
        const src = await blobURL(data.audio_url);
        if (ticket !== generation.current) {
          URL.revokeObjectURL(src);
          return;
        }
        url.current = src;
        const el = new Audio(src);
        audio.current = el;
        el.onended = () => set("idle");
        await el.play();
        set("playing");
      }
    } catch (e) {
      set("idle");
      error(e instanceof Error ? e.message : "Audio belum tersedia.");
    }
  }
  return (
    <div className={"tts " + (compact ? "compact" : "")}>
      <div className="tts-row">
        {!compact && (
          <span className="tile-icon lilac">
            <AudioLines />
          </span>
        )}
        <button
          className="secondary"
          disabled={state === "loading"}
          onClick={() => play()}
        >
          {state === "playing" ? <Pause /> : <Play />}
          {state === "playing"
            ? "Jeda"
            : state === "paused"
              ? "Lanjutkan"
              : label}
        </button>
        <button
          className="icon-btn"
          aria-label={"Ulangi " + label.toLowerCase()}
          onClick={() => play(true)}
          disabled={state === "loading"}
        >
          <RotateCcw />
        </button>
        {!compact && (
          <label className="inline">
            Kecepatan
            <select
              value={p.speech_rate}
              onChange={(e) =>
                save({ ...p, speech_rate: Number(e.target.value) }).catch((x) =>
                  error(x.message),
                )
              }
            >
              {[...new Set([0.75, 1, 1.25, 1.5, 1.75, 2, p.speech_rate])]
                .sort()
                .map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
            </select>
          </label>
        )}
      </div>
      <span role="status" className="sub">
        {state === "loading" ? "Menyiapkan audio…" : ""}
      </span>
      <Notice error>{err}</Notice>
    </div>
  );
}

export function TeacherNarrationPlayer({
  caption,
  fallbackUrl,
  label = "Putar rekaman guru",
  onTimeChange,
}: {
  caption: string;
  fallbackUrl?: string | null;
  label?: string;
  onTimeChange?: (time: number) => void;
}) {
  const { p } = usePrefs(),
    [state, set] = useState("idle"),
    [err, error] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null),
    speech = useRef<SpeechSynthesisUtterance | null>(null),
    generation = useRef(0);

  const segments = parseCaptionSegments(caption);

  function stop() {
    generation.current++;
    if (audio.current) {
      audio.current.pause();
      audio.current = null;
    }
    if (speech.current) {
      speech.current.onend = null;
      speech.current.onerror = null;
      window.speechSynthesis?.cancel();
      speech.current = null;
    }
  }

  useEffect(() => {
    stop();
    set("idle");
    error("");
    onTimeChange?.(0);
    return stop;
  }, [caption, p.speech_rate]);

  function speakSegment(
    index: number,
    voice: SpeechSynthesisVoice | null,
    ticket: number,
  ) {
    if (ticket !== generation.current) return;
    if (index >= segments.length) {
      speech.current = null;
      set("idle");
      return;
    }
    const segment = segments[index];
    onTimeChange?.(segment.start + 0.01);
    const utterance = createFemaleUtterance(segment.text, p.speech_rate, voice);
    speech.current = utterance;
    utterance.onend = () => speakSegment(index + 1, voice, ticket);
    utterance.onerror = () => {
      if (ticket !== generation.current) return;
      speech.current = null;
      set("idle");
      error(
        "Suara gagal diputar. Periksa suara Bahasa Indonesia pada perangkat.",
      );
    };
    window.speechSynthesis.speak(utterance);
  }

  async function play(restart = false) {
    error("");
    try {
      if (!restart && state === "playing") {
        if (audio.current) audio.current.pause();
        else window.speechSynthesis.pause();
        set("paused");
        return;
      }
      if (!restart && state === "paused") {
        if (audio.current) await audio.current.play();
        else window.speechSynthesis.resume();
        set("playing");
        return;
      }
      stop();
      const ticket = generation.current;
      if (!segments.length) {
        if (!fallbackUrl) throw Error("Rekaman belum tersedia.");
        const el = new Audio(fallbackUrl);
        audio.current = el;
        el.playbackRate = p.speech_rate;
        el.ontimeupdate = () => onTimeChange?.(el.currentTime);
        el.onended = () => set("idle");
        await el.play();
        set("playing");
        return;
      }
      if (!window.speechSynthesis) {
        if (!fallbackUrl)
          throw Error("Pembaca suara perangkat belum tersedia.");
        const el = new Audio(fallbackUrl);
        audio.current = el;
        el.playbackRate = p.speech_rate;
        el.ontimeupdate = () => onTimeChange?.(el.currentTime);
        el.onended = () => set("idle");
        await el.play();
        set("playing");
        return;
      }
      set("loading");
      const voices = await loadSpeechVoices();
      if (ticket !== generation.current) return;
      const femaleVoice = pickFemaleIndonesianVoice(voices);
      if (!femaleVoice && fallbackUrl) {
        const el = new Audio(fallbackUrl);
        audio.current = el;
        el.playbackRate = p.speech_rate;
        el.ontimeupdate = () => onTimeChange?.(el.currentTime);
        el.onended = () => set("idle");
        await el.play();
        set("playing");
        return;
      }
      set("playing");
      speakSegment(0, femaleVoice, ticket);
    } catch (e) {
      set("idle");
      error(e instanceof Error ? e.message : "Audio belum tersedia.");
    }
  }

  return (
    <div className="tts compact" aria-label="Rekaman penjelasan guru">
      <div className="tts-row">
        <button
          type="button"
          className="secondary"
          disabled={state === "loading"}
          onClick={() => play()}
        >
          {state === "playing" ? <Pause /> : <Play />}
          {state === "playing"
            ? "Jeda"
            : state === "paused"
              ? "Lanjutkan"
              : label}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={"Ulangi " + label.toLowerCase()}
          onClick={() => play(true)}
          disabled={state === "loading"}
        >
          <RotateCcw />
        </button>
      </div>
      <span role="status" className="sub">
        {state === "loading" ? "Menyiapkan audio…" : ""}
      </span>
      <Notice error>{err}</Notice>
    </div>
  );
}
