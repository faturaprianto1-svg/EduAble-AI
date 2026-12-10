import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Play, Pause, RotateCcw, AudioLines } from "lucide-react";
import { resolveQuestionNarration, releaseNarrationSource } from "../services/questionNarration";
import {
  claimAudioFocus,
  registerAudioPauseListener,
  releaseAudioFocus,
} from "../services/audioController";
import {
  createFemaleUtterance,
  isCanceledSpeechError,
  loadSpeechVoices,
  parseCaptionSegments,
  pickFemaleIndonesianVoice,
  splitSpeechSegments,
} from "../services/speechVoice";
import { usePrefs } from "../context/AccessibilityContext";
import { Notice } from "./ui";

type PlayerState = "idle" | "loading" | "playing" | "paused";
type PlaybackMode = "none" | "audio" | "speech";

function detachAudioListeners(el: HTMLAudioElement | null) {
  if (!el) return;
  el.onended = null;
  el.onerror = null;
  el.ontimeupdate = null;
}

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
    [state, setState] = useState<PlayerState>("idle"),
    [err, setErr] = useState(""),
    [note, setNote] = useState("");
  const ownerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null),
    speechRef = useRef<SpeechSynthesisUtterance | null>(null),
    voiceRef = useRef<SpeechSynthesisVoice | null>(null),
    blobUrlRef = useRef(""),
    generationRef = useRef(0),
    pausedRef = useRef(false),
    modeRef = useRef<PlaybackMode>("none"),
    segmentIdxRef = useRef(0),
    pausedAtRef = useRef(0),
    stateRef = useRef<PlayerState>("idle");

  const segments = useMemo(() => splitSpeechSegments(text), [text]);

  function setStatus(next: PlayerState) {
    stateRef.current = next;
    setState(next);
  }

  function clearSpeechHardware() {
    if (!speechRef.current) return;
    speechRef.current.onend = null;
    speechRef.current.onerror = null;
    speechRef.current = null;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore missing speechSynthesis support.
    }
  }

  function hardStop(resetPosition = true) {
    generationRef.current++;
    pausedRef.current = false;
    if (audioRef.current) {
      detachAudioListeners(audioRef.current);
      audioRef.current.pause();
      audioRef.current = null;
    }
    clearSpeechHardware();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = "";
    }
    modeRef.current = "none";
    if (resetPosition) {
      segmentIdxRef.current = 0;
      pausedAtRef.current = 0;
      setNote("");
    }
    releaseAudioFocus(ownerId);
    setStatus("idle");
  }

  function pauseCurrent() {
    const curState = stateRef.current;
    if (curState === "loading") {
      hardStop(true);
      return;
    }
    if (curState !== "playing") return;
    generationRef.current++;
    pausedRef.current = true;
    releaseAudioFocus(ownerId);
    if (modeRef.current === "audio" && audioRef.current) {
      pausedAtRef.current = audioRef.current.currentTime;
      audioRef.current.pause();
      setNote("");
      setStatus("paused");
      return;
    }
    if (modeRef.current === "speech") {
      clearSpeechHardware();
      if (segments.length > 1) {
        setNote(
          `Dijeda di kalimat ${segmentIdxRef.current + 1} dari ${segments.length}. Lanjutkan memutar dari awal kalimat aktif.`,
        );
      } else {
        setNote("Dijeda. Tekan Lanjutkan untuk memutar dari awal kalimat.");
      }
      setStatus("paused");
      return;
    }
    hardStop(true);
  }

  useEffect(() => {
    hardStop(true);
    setErr("");
    return () => {
      hardStop(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, p.speech_rate]);

  function speakFrom(index: number, ticket: number) {
    if (ticket !== generationRef.current || pausedRef.current) return;
    if (!window.speechSynthesis) {
      hardStop(true);
      setErr("Pembaca suara perangkat belum tersedia.");
      return;
    }
    if (index >= segments.length) {
      hardStop(true);
      return;
    }
    segmentIdxRef.current = index;
    modeRef.current = "speech";
    const utterance = createFemaleUtterance(
      segments[index],
      p.speech_rate,
      voiceRef.current,
    );
    speechRef.current = utterance;
    utterance.onend = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      speakFrom(index + 1, ticket);
    };
    utterance.onerror = (ev: Event) => {
      if (
        isCanceledSpeechError(ev) ||
        ticket !== generationRef.current ||
        pausedRef.current
      ) {
        return;
      }
      hardStop(true);
      setErr(
        "Suara gagal diputar. Periksa suara Bahasa Indonesia pada perangkat.",
      );
    };
    window.speechSynthesis.speak(utterance);
  }

  async function startAudioElement(
    src: string,
    ticket: number,
    revokeOnCleanup = false,
  ) {
    if (ticket !== generationRef.current || pausedRef.current) {
      if (revokeOnCleanup) URL.revokeObjectURL(src);
      return;
    }
    if (revokeOnCleanup) blobUrlRef.current = src;
    const el = new Audio(src);
    el.playbackRate = p.speech_rate;
    el.onended = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      hardStop(true);
    };
    el.onerror = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      hardStop(true);
      setErr("Audio belum tersedia.");
    };
    audioRef.current = el;
    modeRef.current = "audio";
    pausedAtRef.current = 0;
    await el.play();
    if (ticket !== generationRef.current || pausedRef.current) {
      detachAudioListeners(el);
      el.pause();
      if (audioRef.current === el) audioRef.current = null;
      return;
    }
    setNote("");
    setStatus("playing");
  }

  async function resumePlayback() {
    if (stateRef.current !== "paused") return;
    claimAudioFocus(ownerId, pauseCurrent);
    pausedRef.current = false;
    setErr("");
    setNote("");
    const ticket = ++generationRef.current;

    if (modeRef.current === "audio" && audioRef.current) {
      const el = audioRef.current;
      el.playbackRate = p.speech_rate;
      if (
        Number.isFinite(pausedAtRef.current) &&
        Math.abs(el.currentTime - pausedAtRef.current) > 0.05
      ) {
        el.currentTime = pausedAtRef.current;
      }
      setStatus("playing");
      await el.play();
      if (ticket !== generationRef.current || pausedRef.current) {
        el.pause();
        return;
      }
      return;
    }

    if (modeRef.current === "speech") {
      setStatus("playing");
      speakFrom(segmentIdxRef.current, ticket);
      return;
    }

    await play(true);
  }

  async function play(restart = false) {
    setErr("");
    try {
      if (!restart && stateRef.current === "loading") {
        hardStop(true);
        return;
      }
      if (!restart && stateRef.current === "playing") {
        pauseCurrent();
        return;
      }
      if (!restart && stateRef.current === "paused") {
        await resumePlayback();
        return;
      }

      hardStop(true);
      claimAudioFocus(ownerId, pauseCurrent);
      pausedRef.current = false;
      const ticket = ++generationRef.current;
      setStatus("loading");

      let source;
      try {
        source = await resolveQuestionNarration(text, p.speech_rate, mid);
      } catch (error) {
        if (ticket !== generationRef.current || pausedRef.current) return;
        throw error;
      }
      if (ticket !== generationRef.current || pausedRef.current) {
        releaseNarrationSource(source);
        return;
      }
      if (source.kind === "audio") {
        await startAudioElement(source.url, ticket, source.url.startsWith("blob:"));
      } else {
        voiceRef.current = source.voice;
        setNote("");
        setStatus("playing");
        speakFrom(0, ticket);
      }
    } catch (e) {
      if (!pausedRef.current) {
        hardStop(true);
        setErr(e instanceof Error ? e.message : "Audio belum tersedia.");
      }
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
          type="button"
          className="secondary"
          onClick={() => void play()}
        >
          {state === "playing" ? <Pause /> : <Play />}
          {state === "playing"
            ? "Jeda"
            : state === "loading"
              ? "Batal"
              : state === "paused"
                ? "Lanjutkan"
                : label}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={"Ulangi " + label.toLowerCase()}
          onClick={() => void play(true)}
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
                  setErr(x.message),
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
        {state === "loading" ? "Menyiapkan audio…" : note}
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
    [state, setState] = useState<PlayerState>("idle"),
    [err, setErr] = useState(""),
    [note, setNote] = useState("");
  const ownerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null),
    speechRef = useRef<SpeechSynthesisUtterance | null>(null),
    voiceRef = useRef<SpeechSynthesisVoice | null>(null),
    generationRef = useRef(0),
    pausedRef = useRef(false),
    modeRef = useRef<PlaybackMode>("none"),
    segmentIdxRef = useRef(0),
    pausedAtRef = useRef(0),
    stateRef = useRef<PlayerState>("idle");

  const segments = useMemo(() => parseCaptionSegments(caption), [caption]);

  function setStatus(next: PlayerState) {
    stateRef.current = next;
    setState(next);
  }

  function clearSpeechHardware() {
    if (!speechRef.current) return;
    speechRef.current.onend = null;
    speechRef.current.onerror = null;
    speechRef.current = null;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore environments without speechSynthesis.
    }
  }

  function hardStop(resetPosition = true) {
    generationRef.current++;
    pausedRef.current = false;
    if (audioRef.current) {
      detachAudioListeners(audioRef.current);
      audioRef.current.pause();
      audioRef.current = null;
    }
    clearSpeechHardware();
    modeRef.current = "none";
    if (resetPosition) {
      segmentIdxRef.current = 0;
      pausedAtRef.current = 0;
      setNote("");
      onTimeChange?.(0);
    }
    releaseAudioFocus(ownerId);
    setStatus("idle");
  }

  function pauseCurrent() {
    const curState = stateRef.current;
    if (curState === "loading") {
      hardStop(true);
      return;
    }
    if (curState !== "playing") return;
    generationRef.current++;
    pausedRef.current = true;
    releaseAudioFocus(ownerId);

    if (modeRef.current === "audio" && audioRef.current) {
      pausedAtRef.current = audioRef.current.currentTime;
      audioRef.current.pause();
      onTimeChange?.(pausedAtRef.current);
      setNote("");
      setStatus("paused");
      return;
    }
    if (modeRef.current === "speech") {
      clearSpeechHardware();
      if (segments.length) {
        onTimeChange?.(segments[segmentIdxRef.current].start + 0.01);
        setNote(
          `Dijeda di segmen ${segmentIdxRef.current + 1} dari ${segments.length}. Lanjutkan memutar dari awal segmen aktif.`,
        );
      }
      setStatus("paused");
      return;
    }
    hardStop(true);
  }

  useEffect(() => {
    hardStop(true);
    setErr("");
    return () => {
      hardStop(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caption, p.speech_rate]);

  function speakSegment(index: number, ticket: number) {
    if (ticket !== generationRef.current || pausedRef.current) return;
    if (!window.speechSynthesis) {
      hardStop(true);
      setErr("Pembaca suara perangkat belum tersedia.");
      return;
    }
    if (index >= segments.length) {
      hardStop(true);
      return;
    }
    segmentIdxRef.current = index;
    modeRef.current = "speech";
    const segment = segments[index];
    onTimeChange?.(segment.start + 0.01);
    const utterance = createFemaleUtterance(
      segment.text,
      p.speech_rate,
      voiceRef.current,
    );
    speechRef.current = utterance;
    utterance.onend = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      speakSegment(index + 1, ticket);
    };
    utterance.onerror = (ev: Event) => {
      if (
        isCanceledSpeechError(ev) ||
        ticket !== generationRef.current ||
        pausedRef.current
      ) {
        return;
      }
      hardStop(true);
      setErr(
        "Suara gagal diputar. Periksa suara Bahasa Indonesia pada perangkat.",
      );
    };
    window.speechSynthesis.speak(utterance);
  }

  async function startFallbackAudio(url: string, ticket: number) {
    if (ticket !== generationRef.current || pausedRef.current) return;
    const el = new Audio(url);
    el.playbackRate = p.speech_rate;
    el.ontimeupdate = () => {
      if (ticket === generationRef.current && !pausedRef.current) {
        pausedAtRef.current = el.currentTime;
        onTimeChange?.(el.currentTime);
      }
    };
    el.onended = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      hardStop(true);
    };
    el.onerror = () => {
      if (ticket !== generationRef.current || pausedRef.current) return;
      hardStop(true);
      setErr("Rekaman belum tersedia.");
    };
    audioRef.current = el;
    modeRef.current = "audio";
    pausedAtRef.current = 0;
    await el.play();
    if (ticket !== generationRef.current || pausedRef.current) {
      detachAudioListeners(el);
      el.pause();
      if (audioRef.current === el) audioRef.current = null;
      return;
    }
    setNote("");
    setStatus("playing");
  }

  async function resumePlayback() {
    if (stateRef.current !== "paused") return;
    claimAudioFocus(ownerId, pauseCurrent);
    pausedRef.current = false;
    setErr("");
    setNote("");
    const ticket = ++generationRef.current;

    if (modeRef.current === "audio" && audioRef.current) {
      const el = audioRef.current;
      el.playbackRate = p.speech_rate;
      if (
        Number.isFinite(pausedAtRef.current) &&
        Math.abs(el.currentTime - pausedAtRef.current) > 0.05
      ) {
        el.currentTime = pausedAtRef.current;
      }
      setStatus("playing");
      await el.play();
      if (ticket !== generationRef.current || pausedRef.current) {
        el.pause();
        return;
      }
      return;
    }

    if (modeRef.current === "speech") {
      setStatus("playing");
      speakSegment(segmentIdxRef.current, ticket);
      return;
    }

    await play(true);
  }

  async function play(restart = false) {
    setErr("");
    try {
      if (!restart && stateRef.current === "loading") {
        hardStop(true);
        return;
      }
      if (!restart && stateRef.current === "playing") {
        pauseCurrent();
        return;
      }
      if (!restart && stateRef.current === "paused") {
        await resumePlayback();
        return;
      }

      hardStop(true);
      claimAudioFocus(ownerId, pauseCurrent);
      pausedRef.current = false;
      const ticket = ++generationRef.current;

      if (!segments.length) {
        if (!fallbackUrl) throw Error("Rekaman belum tersedia.");
        await startFallbackAudio(fallbackUrl, ticket);
        return;
      }
      if (!window.speechSynthesis) {
        if (!fallbackUrl) {
          throw Error("Pembaca suara perangkat belum tersedia.");
        }
        await startFallbackAudio(fallbackUrl, ticket);
        return;
      }

      setStatus("loading");
      const voices = await loadSpeechVoices();
      if (ticket !== generationRef.current || pausedRef.current) return;
      const femaleVoice = pickFemaleIndonesianVoice(voices);
      voiceRef.current = femaleVoice;
      if (!femaleVoice && fallbackUrl) {
        await startFallbackAudio(fallbackUrl, ticket);
        return;
      }
      setNote("");
      setStatus("playing");
      speakSegment(0, ticket);
    } catch (e) {
      if (!pausedRef.current) {
        hardStop(true);
        setErr(e instanceof Error ? e.message : "Audio belum tersedia.");
      }
    }
  }

  return (
    <div className="tts compact" aria-label="Rekaman penjelasan guru">
      <div className="tts-row">
        <button
          type="button"
          className="secondary"
          onClick={() => void play()}
        >
          {state === "playing" ? <Pause /> : <Play />}
          {state === "playing"
            ? "Jeda"
            : state === "loading"
              ? "Batal"
              : state === "paused"
                ? "Lanjutkan"
                : label}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={"Ulangi " + label.toLowerCase()}
          onClick={() => void play(true)}
        >
          <RotateCcw />
        </button>
      </div>
      <span role="status" className="sub">
        {state === "loading" ? "Menyiapkan audio…" : note}
      </span>
      <Notice error>{err}</Notice>
    </div>
  );
}

export function SyncedNativeAudio({
  src,
  ariaLabel,
  onTimeUpdate,
}: {
  src: string;
  ariaLabel: string;
  onTimeUpdate?: (time: number) => void;
}) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const ownerId = useId();

  useEffect(() => {
    const unregister = registerAudioPauseListener(() => {
      if (ref.current && !ref.current.paused) {
        ref.current.pause();
      }
    });
    return () => {
      unregister();
      releaseAudioFocus(ownerId);
      if (ref.current && !ref.current.paused) {
        ref.current.pause();
      }
    };
  }, [ownerId]);

  return (
    <audio
      ref={ref}
      controls
      src={src}
      aria-label={ariaLabel}
      onPlay={() =>
        claimAudioFocus(ownerId, () => {
          if (ref.current && !ref.current.paused) ref.current.pause();
        })
      }
      onPause={() => releaseAudioFocus(ownerId)}
      onEnded={() => releaseAudioFocus(ownerId)}
      onTimeUpdate={(e) => onTimeUpdate?.(e.currentTarget.currentTime)}
    />
  );
}
