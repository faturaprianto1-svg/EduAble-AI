import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Mic, MicOff, Pause, Play } from "lucide-react";
import { pauseAllEduableAudio } from "../services/audioController";
import { Notice } from "./ui";

type DictationStatus = "idle" | "listening" | "paused" | "unsupported" | "error";

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [idx: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorLike extends Event {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function appendDictatedText(
  existing: string,
  spoken: string,
  maxLength: number,
): string {
  const cleanSpoken = spoken.trim();
  if (!cleanSpoken) return existing;
  if (!existing) return cleanSpoken.slice(0, maxLength);
  const needsSpace =
    !/\s$/.test(existing) && !/^[.,?!:;]/.test(cleanSpoken);
  const joined = needsSpace
    ? `${existing} ${cleanSpoken}`
    : `${existing}${cleanSpoken}`;
  return joined.slice(0, maxLength);
}

export function SpeechDictationControls({
  draft,
  maxLength,
  lessonId,
  disabled = false,
  onChangeDraft,
  inputRef,
}: {
  draft: string;
  maxLength: number;
  lessonId: number;
  disabled?: boolean;
  onChangeDraft: (next: string) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const supported = getSpeechRecognitionCtor() !== null;
  const [status, setStatus] = useState<DictationStatus>(() =>
    supported ? "idle" : "unsupported",
  );
  const [interim, setInterim] = useState("");
  const [liveStatus, setLiveStatus] = useState("");
  const [err, setErr] = useState("");

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionRef = useRef(0);
  const manualStopRef = useRef(false);
  const finalizedIndicesRef = useRef<Set<number>>(new Set());
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  function teardownRecognition(abort = false) {
    sessionRef.current++;
    manualStopRef.current = true;
    const rec = recRef.current;
    recRef.current = null;
    finalizedIndicesRef.current.clear();
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        if (abort) rec.abort();
        else rec.stop();
      } catch {
        // Ignore teardown errors when recognition already ended.
      }
    }
    setInterim("");
  }

  useEffect(() => {
    teardownRecognition(true);
    setErr("");
    setLiveStatus("");
    setStatus(getSpeechRecognitionCtor() ? "idle" : "unsupported");
    return () => {
      teardownRecognition(true);
    };
  }, [lessonId]);

  function startSession(isResume: boolean) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatus("unsupported");
      setErr(
        "Dikte suara belum didukung pada peramban ini. Silakan ketik langsung di kolom pertanyaan.",
      );
      return;
    }

    // Stop any app audio before requesting the mic so app playback is never transcribed.
    pauseAllEduableAudio();
    teardownRecognition(true);

    setErr("");
    const ticket = ++sessionRef.current;
    manualStopRef.current = false;
    finalizedIndicesRef.current.clear();

    const rec = new Ctor();
    rec.lang = "id-ID";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      if (ticket !== sessionRef.current) return;
      const partial: string[] = [];
      let nextDraft = draftRef.current;
      let changed = false;

      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (!res || !res[0]) continue;
        const phrase = String(res[0].transcript || "").trim();
        if (!phrase) continue;
        if (res.isFinal) {
          if (finalizedIndicesRef.current.has(i)) continue;
          finalizedIndicesRef.current.add(i);
          if (nextDraft.length >= maxLength) {
            setLiveStatus(`Batas ${maxLength} karakter tercapai.`);
            continue;
          }
          const updated = appendDictatedText(nextDraft, phrase, maxLength);
          if (updated !== nextDraft) {
            nextDraft = updated;
            changed = true;
          }
        } else {
          partial.push(phrase);
        }
      }

      if (changed) {
        draftRef.current = nextDraft;
        onChangeDraft(nextDraft);
      }
      setInterim(partial.join(" ").trim());
    };

    rec.onerror = (ev) => {
      if (ticket !== sessionRef.current) return;
      const code = ev.error || "";
      if (code === "aborted") return;
      teardownRecognition(true);
      if (code === "no-speech") {
        setStatus("paused");
        setLiveStatus(
          "Hening terdeteksi. Tekan Lanjutkan dikte atau koreksi teks dengan keyboard.",
        );
        return;
      }
      setStatus("error");
      if (code === "not-allowed" || code === "service-not-allowed") {
        setErr(
          "Izin mikrofon ditolak atau belum diberikan. Kamu tetap dapat mengetik dan mengoreksi pertanyaan di kolom teks.",
        );
      } else if (code === "audio-capture") {
        setErr(
          "Mikrofon tidak terdeteksi atau terputus. Lanjutkan mengetik langsung di kolom pertanyaan.",
        );
      } else if (code === "network") {
        setErr(
          "Koneksi pengenalan suara terganggu. Drafmu tetap tersimpan dan bisa disunting lewat keyboard.",
        );
      } else {
        setErr(
          "Pengenalan suara terhenti. Kamu masih bisa melanjutkan dengan keyboard.",
        );
      }
      setLiveStatus("Dikte berhenti.");
    };

    rec.onend = () => {
      if (ticket !== sessionRef.current) return;
      recRef.current = null;
      setInterim("");
      if (!manualStopRef.current) {
        setStatus("paused");
        setLiveStatus(
          "Sesi hening berakhir dan dikte dijeda. Tekan Lanjutkan dikte atau koreksi teks.",
        );
      }
    };

    recRef.current = rec;
    try {
      rec.start();
      setStatus("listening");
      setLiveStatus(
        isResume
          ? "Melanjutkan dikte Bahasa Indonesia…"
          : "Mendengarkan dikte Bahasa Indonesia…",
      );
    } catch {
      teardownRecognition(true);
      setStatus("error");
      setErr(
        "Mikrofon tidak dapat dimulai saat ini. Gunakan keyboard untuk mengetik pertanyaan.",
      );
    }
  }

  function pauseDictation() {
    teardownRecognition(false);
    setStatus("paused");
    setLiveStatus(
      "Dikte dijeda dan mikrofon dilepaskan. Koreksi teks lalu tekan Lanjutkan dikte atau Kirim pertanyaan.",
    );
  }

  function finishDictation() {
    teardownRecognition(false);
    setStatus("idle");
    setLiveStatus(
      "Dikte selesai. Periksa teks pertanyaan lalu tekan Kirim pertanyaan.",
    );
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  return (
    <div className="dictation-box">
      <div className="dictation-controls">
        {status === "listening" ? (
          <>
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={pauseDictation}
            >
              <Pause size={16} aria-hidden="true" /> Jeda dikte
            </button>
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={finishDictation}
            >
              <Check size={16} aria-hidden="true" /> Selesai dikte
            </button>
          </>
        ) : status === "paused" ? (
          <>
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={() => startSession(true)}
            >
              <Play size={16} aria-hidden="true" /> Lanjutkan dikte
            </button>
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={finishDictation}
            >
              <Check size={16} aria-hidden="true" /> Selesai dikte
            </button>
          </>
        ) : (
          <button
            type="button"
            className="secondary"
            disabled={disabled || status === "unsupported"}
            onClick={() => startSession(false)}
          >
            {status === "unsupported" ? (
              <MicOff size={16} aria-hidden="true" />
            ) : (
              <Mic size={16} aria-hidden="true" />
            )}
            Mulai dikte
          </button>
        )}

        {status === "listening" && (
          <span className="chip dictation-live">Mendengarkan</span>
        )}
        {status === "paused" && (
          <span className="chip">Dijeda</span>
        )}
      </div>

      <p className="sub dictation-note">
        Dikte memakai pengenalan suara Bahasa Indonesia (id-ID) pada peramban/perangkat. Suara tidak direkam ke log atau database. Mengucapkan kata seperti &ldquo;kirim&rdquo; masuk sebagai teks.
      </p>

      {interim && (
        <div className="inset dictation-interim" aria-live="off">
          <small>Teks sementara (dapat berubah saat kamu berbicara):</small>
          <p>{interim}</p>
        </div>
      )}

      {liveStatus && (
        <p className="sub" role="status" aria-live="polite">
          {liveStatus}
        </p>
      )}

      <Notice error>
        {err ||
          (status === "unsupported"
            ? "Peramban ini tidak menyediakan pengenalan suara. Ketik langsung di kolom Pertanyaanmu."
            : "")}
      </Notice>
    </div>
  );
}
