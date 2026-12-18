import { spokenCaption } from "./spokenCaption";
import { FilmShelf } from "./FilmShelf";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  CloudRain,
  Download,
  Film,
  KeyRound,
  LoaderCircle,
  Pause,
  PieChart,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import {
  claimAudioFocus,
  releaseAudioFocus,
} from "../../services/audioController";
import {
  createFemaleUtterance,
  loadSpeechVoices,
  pickFemaleIndonesianVoice,
  splitSpeechSegments,
} from "../../services/speechVoice";
import type { Data } from "../../services/types";
import {
  buildEducationalOmniPrompt,
  generateGeminiOmniVideo,
  getSavedGeminiKey,
  saveGeminiKey,
} from "./geminiOmniVideo";
import { drawScene } from "./illustrations";
import { drawStudy } from "./film";
import { hasDiagram } from "./conceptIllustration";
import { lessons, type Lesson, type Topic } from "./lessons";
import { dedicatedSession, sessionForMaterial } from "./moduleSession";
import { useSceneNarration } from "./useSceneNarration";
import {
  generateLessonVideo,
  publishedFilm,
  getCachedLessonVideo,
  setCachedLessonVideo,
  type GeneratedLessonVideo,
  type VideoRenderProgress,
} from "./videoGenerator";
import "./animatedLesson.css";

function Player({
  topic,
  lesson,
  initialRate = 1,
  startInVideo = false,
  materialId,
}: {
  topic: Topic | null;
  lesson: Lesson;
  initialRate?: number;
  startInVideo?: boolean;
  materialId?: number;
}) {
  const {
    audio,
    index,
    status,
    speed,
    playing,
    progress,
    pause,
    play,
    selectStep,
    changeSpeed,
  } = useSceneNarration(lesson.frames, initialRate, materialId);

  const videoFocusId = useId();
  const cacheKey = JSON.stringify([topic, materialId, lesson.frames]);
  const [film, setFilm] = useState<GeneratedLessonVideo | null>(null);
  const [filmLoading, setFilmLoading] = useState(!!topic || !!lesson.filmId);
  useEffect(() => {
    let alive = true;
    let url: string | undefined;
    void publishedFilm(lesson, topic).then((movie) => {
      if (!alive) {
        if (movie) URL.revokeObjectURL(movie.vttUrl);
        return;
      }
      url = movie?.vttUrl;
      setFilm(movie);
      setFilmLoading(false);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [lesson, topic]);

  const mediaQuery = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => window.matchMedia(mediaQuery).matches,
  );
  const [viewMode, setViewMode] = useState<"interactive" | "video">(
    startInVideo ? "video" : "interactive",
  );
  const [custom, setGenerated] = useState<GeneratedLessonVideo | null>(() =>
    getCachedLessonVideo(cacheKey),
  );
  const generated = custom ?? film;
  const [videoStep, setVideoStep] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [renderProgress, setRenderProgress] =
    useState<VideoRenderProgress | null>(null);
  const [videoError, setVideoError] = useState("");

  // Optional Gemini Omni 1.2 Flash AI Video Studio state
  const [omniOpen, setOmniOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => getSavedGeminiKey());
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [omniPrompt, setOmniPrompt] = useState(() =>
    buildEducationalOmniPrompt(lesson),
  );
  const [omniEditInstruction, setOmniEditInstruction] = useState("");

  const canvas = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const renderAbortRef = useRef<AbortController | null>(null);
  const spokenChapterRef = useRef(-1);
  const speechRunIdRef = useRef(0);

  function stopSyncedVideoSpeech() {
    speechRunIdRef.current += 1;
    spokenChapterRef.current = -1;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function speakSyncedVideoChapter(
    videoObj: GeneratedLessonVideo,
    chapterIdx: number,
    rateToUse: number,
  ) {
    if (videoObj.narrationMode !== "synced-speech") return;
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (videoRef.current?.muted) return;
    if (spokenChapterRef.current === chapterIdx) return;

    const ch = videoObj.chapters[chapterIdx];
    if (!ch?.caption) return;

    spokenChapterRef.current = chapterIdx;
    const runId = ++speechRunIdRef.current;
    window.speechSynthesis.cancel();

    void loadSpeechVoices().then((voices) => {
      if (speechRunIdRef.current !== runId) return;
      const el = videoRef.current;
      if (!el || el.paused || el.muted) return;
      const voice = pickFemaleIndonesianVoice(voices);
      const segments = splitSpeechSegments(spokenCaption(ch.caption));
      let segIdx = 0;

      const speakNext = () => {
        if (speechRunIdRef.current !== runId) return;
        const vid = videoRef.current;
        if (!vid || vid.paused || vid.muted) return;
        if (segIdx >= segments.length) return;
        const utt = createFemaleUtterance(segments[segIdx], rateToUse, voice);
        utt.onend = () => {
          segIdx += 1;
          speakNext();
        };
        utt.onerror = () => {};
        window.speechSynthesis.speak(utt);
      };
      speakNext();
    });
  }

  function findChapterAtTime(videoObj: GeneratedLessonVideo, timeSec: number) {
    return (
      videoObj.chapters.find(
        (ch) => timeSec >= ch.startSec && timeSec < ch.endSec,
      ) || videoObj.chapters[videoObj.chapters.length - 1]
    );
  }

  const inVideoView = viewMode === "video" && !!generated;
  const activeIndex = inVideoView
    ? Math.min(lesson.frames.length - 1, Math.max(0, videoStep))
    : index;
  const frame = lesson.frames[activeIndex] || lesson.frames[0];

  const buttonText = inVideoView
    ? videoPlaying
      ? "Jeda"
      : "Putar video"
    : playing
      ? "Jeda"
      : status === "done"
        ? "Putar ulang"
        : status === "paused"
          ? "Lanjutkan"
          : "Putar sesi";

  useEffect(() => {
    const media = window.matchMedia(mediaQuery);
    const preference = () => setReduced(media.matches);
    media.addEventListener("change", preference);
    return () => media.removeEventListener("change", preference);
  }, []);

  useEffect(() => {
    setOmniPrompt(buildEducationalOmniPrompt(lesson));
    setOmniEditInstruction("");
  }, [lesson]);

  useEffect(() => {
    return () => {
      renderAbortRef.current?.abort();
      stopSyncedVideoSpeech();
      releaseAudioFocus(videoFocusId);
    };
  }, [videoFocusId]);

  useLayoutEffect(() => {
    const surface = canvas.current;
    if (!surface || inVideoView) return;
    let raf = 0,
      mounted = true,
      last = -Infinity;
    function paint() {
      if (!mounted || !surface) return;
      const t = reduced ? 1 : progress();
      if (!topic && !hasDiagram(lesson, lesson.frames[index])) {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round((surface.clientWidth || 720) * ratio);
        const h = Math.round((surface.clientHeight || 430) * ratio);
        if (surface.width !== w || surface.height !== h) {
          surface.width = w;
          surface.height = h;
        }
        const brush = surface.getContext("2d");
        if (brush) {
          brush.setTransform(w / 960, 0, 0, h / 560, 0, h / 8);
          brush.fillStyle = "#efe5ce";
          brush.fillRect(0, -70, 960, 560);
          drawStudy(brush, lesson, index, t);
        }
      } else drawScene(surface, topic, index, t, lesson);
    }
    function tick(time: number) {
      if (time - last >= 33) {
        paint();
        last = time;
      }
      raf = requestAnimationFrame(tick);
    }
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(surface);
    document.fonts?.ready.then(paint);
    if (status === "playing" && !reduced) raf = requestAnimationFrame(tick);
    return () => {
      mounted = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [topic, index, status, reduced, lesson, inVideoView]);

  function cancelRender() {
    renderAbortRef.current?.abort();
    renderAbortRef.current = null;
    setRenderProgress(null);
  }

  async function handleGenerateStudioVideo(forceRegenerate = false) {
    if (renderProgress) {
      cancelRender();
      return;
    }
    pause();
    stopSyncedVideoSpeech();
    videoRef.current?.pause();
    setVideoError("");

    const ctrl = new AbortController();
    renderAbortRef.current = ctrl;
    setRenderProgress({ phase: "Menyiapkan studio video HD…", percent: 5 });

    try {
      const result = await generateLessonVideo({
        cacheKey,
        lesson,
        topic,
        materialId,
        speechRate: 1,
        forceRegenerate,
        onProgress: setRenderProgress,
        signal: ctrl.signal,
      });
      setGenerated(result);
      setVideoStep(0);
      setViewMode("video");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        if (generated) {
          if (!inVideoView) setVideoStep(0);
          setViewMode("video");
          setVideoError(
            "Perangkat gagal merekam video baru. Video yang sudah tersedia tetap bisa diputar atau diunduh.",
          );
        } else {
          setVideoError(
            (err as Error)?.message ||
              "Gagal membuat berkas video pembelajaran.",
          );
        }
      }
    } finally {
      if (renderAbortRef.current === ctrl) {
        renderAbortRef.current = null;
      }
      setRenderProgress(null);
    }
  }

  async function handleGenerateOmniVideo(isRevision: boolean) {
    if (renderProgress) {
      cancelRender();
      return;
    }
    pause();
    stopSyncedVideoSpeech();
    videoRef.current?.pause();
    setVideoError("");
    saveGeminiKey(geminiKey);

    const promptToUse = isRevision
      ? omniEditInstruction.trim()
      : omniPrompt.trim();
    if (isRevision && !promptToUse) {
      setVideoError("Tulis instruksi revisi video terlebih dahulu.");
      return;
    }

    const ctrl = new AbortController();
    renderAbortRef.current = ctrl;
    setRenderProgress({
      phase: "Menghubungi Gemini Omni 1.2 Flash…",
      percent: 10,
    });

    try {
      const result = await generateGeminiOmniVideo({
        apiKey: geminiKey,
        lesson,
        prompt: promptToUse,
        aspectRatio,
        previousInteractionId:
          isRevision && generated?.source === "gemini-omni"
            ? generated.interactionId
            : undefined,
        onProgress: setRenderProgress,
        signal: ctrl.signal,
      });
      setCachedLessonVideo(`${cacheKey}:omni`, result);
      setGenerated(result);
      setVideoStep(0);
      setViewMode("video");
      if (isRevision) setOmniEditInstruction("");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setVideoError(
          (err as Error)?.message || "Gagal membuat video AI Gemini Omni.",
        );
      }
    } finally {
      if (renderAbortRef.current === ctrl) {
        renderAbortRef.current = null;
      }
      setRenderProgress(null);
    }
  }

  function jumpToStep(target: number) {
    const clamped = Math.max(0, Math.min(lesson.frames.length - 1, target));
    if (inVideoView && generated) {
      setVideoStep(clamped);
      const el = videoRef.current;
      const ch = generated.chapters[clamped];
      if (el && ch) {
        el.currentTime = ch.startSec + 0.001;
      }
    } else {
      selectStep(clamped);
    }
  }

  function handleRateChange(nextRate: number) {
    changeSpeed(nextRate);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
      if (
        inVideoView &&
        generated &&
        !videoRef.current.paused &&
        generated.narrationMode === "synced-speech"
      ) {
        spokenChapterRef.current = -1;
        speakSyncedVideoChapter(generated, activeIndex, nextRate);
      }
    }
  }

  return (
    <div className="edu-player">
      <div className="edu-stage">
        <div className="edu-studio-bar">
          <div
            className="edu-mode-switch"
            role="group"
            aria-label="Mode tampilan materi visual"
          >
            <button
              type="button"
              className={!inVideoView ? "is-active" : ""}
              aria-pressed={!inVideoView}
              onClick={() => {
                stopSyncedVideoSpeech();
                videoRef.current?.pause();
                setViewMode("interactive");
              }}
            >
              <Play size={14} /> Interaktif
            </button>
            <button
              type="button"
              className={inVideoView ? "is-active" : ""}
              aria-pressed={inVideoView}
              disabled={filmLoading || !!renderProgress}
              onClick={() => {
                pause();
                if (generated) {
                  if (!inVideoView) setVideoStep(0);
                  setViewMode("video");
                } else void handleGenerateStudioVideo(false);
              }}
            >
              <Film size={14} /> Mode Video
            </button>
          </div>

          <div className="edu-studio-actions">
            <button
              type="button"
              className={
                "edu-gen-btn" + (renderProgress ? " is-rendering" : "")
              }
              onClick={() =>
                renderProgress
                  ? cancelRender()
                  : void handleGenerateStudioVideo(!!custom)
              }
            >
              {renderProgress ? (
                <>
                  <X size={15} /> Batal ({renderProgress.percent}%)
                </>
              ) : custom ? (
                <>
                  <RefreshCw size={15} /> Render ulang video
                </>
              ) : (
                <>
                  <Clapperboard size={15} /> Generate Video
                </>
              )}
            </button>

            {inVideoView && generated && !renderProgress && (
              <a
                className="edu-download-btn"
                href={generated.videoUrl}
                download={generated.filename}
              >
                <Download size={15} /> Unduh .{generated.extension}
              </a>
            )}

            <button
              type="button"
              className={"edu-omni-btn" + (omniOpen ? " is-open" : "")}
              aria-expanded={omniOpen}
              onClick={() => setOmniOpen(!omniOpen)}
            >
              <Sparkles size={15} /> AI Video
            </button>
          </div>
        </div>

        <div className={"edu-art" + (inVideoView ? " is-video" : "")}>
          <canvas
            ref={canvas}
            role="img"
            aria-label={frame.description}
            hidden={inVideoView}
          />
          {inVideoView && generated && (
            <div
              className={
                "edu-video-wrap" +
                (generated.source === "gemini-omni" ? "" : " with-captions")
              }
            >
              <video
                key={generated.videoUrl}
                ref={videoRef}
                onError={() => {
                  stopSyncedVideoSpeech();
                  releaseAudioFocus(videoFocusId);
                  setVideoPlaying(false);
                  setViewMode("interactive");
                  if (generated.source === "catalog") setFilm(null);
                  else setGenerated(null);
                  setVideoError(
                    "Video belum bisa dimuat. Putar sesi interaktif atau buat video di perangkat ini.",
                  );
                }}
                className="edu-cinema-video"
                src={generated.videoUrl}
                controls
                playsInline
                preload="auto"
                aria-label={"Video pembelajaran " + lesson.name}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = speed;
                }}
                onPlay={(e) => {
                  pause();
                  setVideoError("");
                  setVideoPlaying(true);
                  claimAudioFocus(videoFocusId, () => {
                    stopSyncedVideoSpeech();
                    videoRef.current?.pause();
                  });
                  const ch = findChapterAtTime(
                    generated,
                    e.currentTarget.currentTime,
                  );
                  if (ch) {
                    setVideoStep(ch.index);
                    speakSyncedVideoChapter(generated, ch.index, speed);
                  }
                }}
                onPause={() => {
                  stopSyncedVideoSpeech();
                  setVideoPlaying(false);
                  releaseAudioFocus(videoFocusId);
                }}
                onEnded={() => {
                  stopSyncedVideoSpeech();
                  setVideoPlaying(false);
                  releaseAudioFocus(videoFocusId);
                }}
                onSeeked={(e) => {
                  const ch = findChapterAtTime(
                    generated,
                    e.currentTarget.currentTime,
                  );
                  if (ch) {
                    setVideoStep(ch.index);
                    if (!e.currentTarget.paused && !e.currentTarget.muted) {
                      spokenChapterRef.current = -1;
                      speakSyncedVideoChapter(generated, ch.index, speed);
                    }
                  }
                }}
                onVolumeChange={(e) => {
                  if (e.currentTarget.muted) {
                    stopSyncedVideoSpeech();
                  } else if (!e.currentTarget.paused) {
                    const ch = findChapterAtTime(
                      generated,
                      e.currentTarget.currentTime,
                    );
                    if (ch) {
                      spokenChapterRef.current = -1;
                      speakSyncedVideoChapter(generated, ch.index, speed);
                    }
                  }
                }}
                onTimeUpdate={(e) => {
                  const ch = findChapterAtTime(
                    generated,
                    e.currentTarget.currentTime,
                  );
                  if (!ch) return;
                  if (ch.index !== videoStep) {
                    setVideoStep(ch.index);
                  }
                  if (
                    !e.currentTarget.paused &&
                    !e.currentTarget.muted &&
                    generated.narrationMode === "synced-speech" &&
                    spokenChapterRef.current !== ch.index
                  ) {
                    speakSyncedVideoChapter(generated, ch.index, speed);
                  }
                }}
              >
                <track
                  kind="captions"
                  src={generated.vttUrl}
                  srcLang="id"
                  label="Bahasa Indonesia"
                />
              </video>
              {generated.source !== "catalog" && (
                <span className="edu-video-badge">
                  <Film size={13} />
                  {generated.source === "gemini-omni"
                    ? "Gemini Omni 1.2 AI · MP4"
                    : generated.narrationMode === "synced-speech"
                      ? `Video Kreatif HD · Suara Soal`
                      : `Video Kreatif HD · ${generated.extension.toUpperCase()}`}
                </span>
              )}
            </div>
          )}

          {!inVideoView && topic && (
            <span className="edu-stage-label">
              {topic === "air" ? (
                <CloudRain size={15} />
              ) : topic === "pecahan" ? (
                <PieChart size={15} />
              ) : (
                <BookOpen size={15} />
              )}{" "}
              {lesson.name}
            </span>
          )}

          {renderProgress && (
            <div
              className="edu-render-overlay"
              role="status"
              aria-live="polite"
            >
              <div className="edu-render-card">
                <div className="edu-render-head">
                  <LoaderCircle size={18} className="spin" />
                  <strong>{renderProgress.phase}</strong>
                </div>
                <div className="edu-render-track" aria-hidden="true">
                  <span style={{ width: `${renderProgress.percent}%` }} />
                </div>
                <small>
                  Menyatukan visual HD, sulih suara Bahasa Indonesia, dan
                  takarir otomatis ({renderProgress.percent}%)
                </small>
              </div>
            </div>
          )}
        </div>

        <div className="edu-controls">
          <button
            type="button"
            className="edu-play"
            onClick={() => {
              if (inVideoView && videoRef.current) {
                if (videoRef.current.paused) {
                  void videoRef.current.play().catch(() => {
                    setVideoError(
                      "Pemutaran tertunda. Coba lagi atau pilih Interaktif.",
                    );
                  });
                } else {
                  stopSyncedVideoSpeech();
                  videoRef.current.pause();
                }
                return;
              }
              if (playing) {
                pause();
              } else {
                play(status === "done" ? 0 : index, status === "paused");
              }
            }}
          >
            {(inVideoView ? videoPlaying : playing) ? (
              <Pause size={17} />
            ) : !inVideoView && status === "done" ? (
              <RotateCcw size={17} />
            ) : (
              <Play size={17} />
            )}{" "}
            {buttonText}
          </button>
          <div className="edu-stepping">
            <button
              type="button"
              disabled={activeIndex === 0}
              aria-label="Langkah sebelumnya"
              onClick={() => jumpToStep(activeIndex - 1)}
            >
              <ChevronLeft size={19} />
            </button>
            <span>
              {activeIndex + 1} / {lesson.frames.length}
            </span>
            <button
              type="button"
              disabled={activeIndex === lesson.frames.length - 1}
              aria-label="Langkah berikutnya"
              onClick={() => jumpToStep(activeIndex + 1)}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        {videoError && (
          <p className="edu-video-error" role="alert">
            {videoError}
          </p>
        )}

        {omniOpen && (
          <div className="edu-omni-panel">
            <div className="edu-omni-head">
              <div>
                <strong>
                  <Sparkles size={15} /> Gemini Omni 1.2 Flash Video Studio
                </strong>
                <p>
                  Opsional: buat video generatif AI (.mp4) langsung dari
                  skenario modul ini. Kunci API hanya disimpan di sesi peramban
                  ini.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Tutup panel AI Video"
                onClick={() => setOmniOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="edu-omni-grid">
              <label>
                <span>
                  <KeyRound size={13} /> Gemini API Key
                </span>
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="Tempel AIza... (tersimpan sementara di tab ini)"
                  value={geminiKey}
                  onChange={(e) => {
                    setGeminiKey(e.target.value);
                    saveGeminiKey(e.target.value);
                  }}
                />
              </label>

              <label>
                <span>Rasio video</span>
                <select
                  value={aspectRatio}
                  onChange={(e) =>
                    setAspectRatio(e.target.value as "16:9" | "9:16")
                  }
                >
                  <option value="16:9">16:9 Lanskap Kelas</option>
                  <option value="9:16">9:16 Vertikal Ponsel</option>
                </select>
              </label>
            </div>

            <label>
              <span>Skenario visual AI</span>
              <textarea
                rows={3}
                value={omniPrompt}
                onChange={(e) => setOmniPrompt(e.target.value)}
              />
            </label>

            <div className="edu-omni-actions">
              <button
                type="button"
                className="edu-gen-btn"
                disabled={!!renderProgress}
                onClick={() => void handleGenerateOmniVideo(false)}
              >
                <Sparkles size={15} /> Buat Video AI (MP4)
              </button>
              <button
                type="button"
                className="edu-omni-reset"
                onClick={() =>
                  setOmniPrompt(buildEducationalOmniPrompt(lesson))
                }
              >
                Reset skenario modul
              </button>
            </div>

            {generated?.source === "gemini-omni" && generated.interactionId && (
              <div className="edu-omni-revision">
                <label>
                  <span>Edit lanjutan (percakapan video multi-tahap)</span>
                  <input
                    type="text"
                    placeholder="Contoh: Perbesar teks label konsep dan buat pencahayaan lebih hangat"
                    value={omniEditInstruction}
                    onChange={(e) => setOmniEditInstruction(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="edu-omni-btn"
                  disabled={!!renderProgress}
                  onClick={() => void handleGenerateOmniVideo(true)}
                >
                  Revisi Video AI
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="edu-script">
        <div className="edu-subject">
          <span className="edu-rule" />
          {lesson.subject}
          {materialId == null ? ` · Modul ${lesson.module}` : ""}
        </div>
        <h3>{frame.title}</h3>
        <p className="edu-caption">{frame.caption}</p>
        {frame.example && (
          <p className="edu-example">
            <strong>Contoh</strong> {frame.example}
          </p>
        )}
        <div
          className="edu-timeline"
          role="group"
          aria-label="Pilih langkah animasi"
        >
          {lesson.frames.map((f, i) => (
            <button
              key={f.title}
              type="button"
              className={
                i === activeIndex ? "current" : i < activeIndex ? "past" : ""
              }
              aria-current={i === activeIndex ? "step" : undefined}
              aria-label={"Langkah " + (i + 1) + ". " + f.title}
              title={f.title}
              onClick={() => jumpToStep(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <div className="edu-options">
          <label className="edu-rate">
            <Volume2 size={15} /> <span>Kecepatan</span>
            <select
              aria-label="Kecepatan narasi animasi"
              value={speed}
              onChange={(e) => handleRateChange(Number(e.target.value))}
            >
              {[...new Set([0.75, 1, 1.25, 1.5, 2, initialRate])]
                .sort((a, b) => a - b)
                .map((r) => (
                  <option key={r} value={r}>
                    {r.toLocaleString("id-ID")}×
                  </option>
                ))}
            </select>
          </label>
          {!inVideoView && (
            <label className="edu-reduced">
              <input
                type="checkbox"
                checked={reduced}
                onChange={(e) => setReduced(e.target.checked)}
              />{" "}
              Kurangi gerak
            </label>
          )}
        </div>
        <p className="edu-player-status" role="status">
          {inVideoView && generated
            ? generated.source === "catalog"
              ? `Video ${Math.ceil(generated.durationSec)} detik dengan narasi dan takarir Indonesia.`
              : generated.narrationMode === "synced-speech"
                ? `Video kreatif siap diputar (${generated.chapters.length} adegan · memakai suara pembaca soal & takarir Bahasa Indonesia).`
                : `Video kreatif siap diputar dan diunduh (${generated.chapters.length} adegan · takarir Bahasa Indonesia aktif).`
            : status === "ready" && film
              ? `Pilih Mode Video untuk menonton film ${Math.ceil(film.durationSec)} detik.`
              : status === "error"
                ? "Rekaman gagal diputar. Coba lagi atau gunakan Langkah berikutnya untuk membaca."
                : status === "done"
                  ? "Sesi selesai."
                  : ""}
        </p>
      </div>
      <details className="edu-transcript">
        <summary>
          <BookOpenText size={16} /> Baca transkrip
        </summary>
        <ol>
          {lesson.frames.map((f) => (
            <li key={f.title}>
              {f.caption}
              {f.example && " " + f.example}
            </li>
          ))}
        </ol>
      </details>
      <audio ref={audio} preload="none" aria-hidden="true" hidden />
    </div>
  );
}

export function AnimationLibrary() {
  const [topic, setTopic] = useState<Topic>("air");
  const [selection, setSelection] = useState(0);
  const player = useRef<HTMLDivElement>(null);
  function openFilm(key: Topic) {
    setTopic(key);
    setSelection((n) => n + 1);
    requestAnimationFrame(() => {
      player.current?.focus({ preventScroll: true });
      player.current?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <section className="edu-library" aria-labelledby="sesi-animasi-title">
      <div className="edu-section-head">
        <div className="edu-section-copy">
          <h2 id="sesi-animasi-title" tabIndex={-1}>
            Belajar lewat animasi
          </h2>
          <p className="edu-section-sub">
            Pilih cerita, dengarkan narasi, atau ikuti langkahnya satu per satu.
          </p>
        </div>
        <label className="edu-grade-picker">
          Pilih kelas
          <select
            value={topic}
            onChange={(e) => openFilm(e.target.value as Topic)}
          >
            {(Object.entries(lessons) as [Topic, (typeof lessons)[Topic]][])
              .sort(([, a], [, b]) => a.grade - b.grade)
              .map(([key, item]) => (
                <option key={key} value={key}>
                  Kelas {item.grade} {item.grade <= 6 ? "SD" : "SMP"} ·{" "}
                  {item.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <FilmShelf topic={topic} select={openFilm} />
      <div
        ref={player}
        tabIndex={-1}
        className="screening"
        role="region"
        aria-label={lessons[topic].name}
      >
        <Player
          key={selection}
          topic={topic}
          lesson={lessons[topic]}
          startInVideo={selection > 0}
        />
      </div>
    </section>
  );
}

function ConceptSession({ material, rate }: { material: Data; rate: number }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  useEffect(() => {
    let active = true;
    void sessionForMaterial(material).then((session) => {
      if (active) setLesson(session);
    });
    return () => {
      active = false;
    };
  }, [material]);
  if (!lesson) return <p role="status">Menyiapkan animasi materi…</p>;
  return (
    <Player
      key={material.id}
      topic={null}
      lesson={lesson}
      initialRate={rate}
      materialId={material.id}
    />
  );
}

export function ModuleAnimation({
  material,
  rate,
}: {
  material: Data;
  rate: number;
}) {
  const topic = dedicatedSession(material);
  const title = topic ? lessons[topic].name : material.topic || material.title;
  return (
    <section className="edu-module-animation" aria-label={`Animasi ${title}`}>
      <div className="edu-module-banner">
        <h2>Animasi {title.toLocaleLowerCase("id")}</h2>
      </div>
      {topic ? (
        <Player
          key={material.id}
          topic={topic}
          lesson={lessons[topic]}
          initialRate={rate}
          materialId={material.id}
        />
      ) : (
        <ConceptSession key={material.id} material={material} rate={rate} />
      )}
    </section>
  );
}
