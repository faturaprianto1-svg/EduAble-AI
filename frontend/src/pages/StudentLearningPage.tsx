import { ModuleAnimation } from "../components/animated/AnimatedLesson";
import { lessons } from "../components/animated/lessons";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Headphones,
  Layers3,
  MessageCircle,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { AccessibilityToolbar } from "../components/AccessibilityToolbar";
import { SpeechDictationControls } from "../components/SpeechDictationControls";
import {
  SyncedNativeAudio,
  TeacherNarrationPlayer,
  TtsAudioPlayer,
} from "../components/TtsAudioPlayer";
import { pauseAllEduableAudio } from "../services/audioController";
import { isDemoRecording } from "../services/speechVoice";
import {
  AI,
  Busy,
  Notice,
  subjectTone,
  toneToTileColor,
  useAction,
  useMedia,
} from "../components/ui";
import { usePrefs } from "../context/AccessibilityContext";
import {
  api,
  ApiError,
  credentials,
  type Data,
  type User,
} from "../services/api";

function makeSubmissionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function Assistant({
  mid,
  topic,
  title,
}: {
  mid: number;
  topic: string;
  title: string;
}) {
  const [q, ask] = useState(""),
    [answer, set] = useState<Data | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const a = useAction();
  const suggestions = [
    `Apa inti dari materi ${title}?`,
    `Jelaskan ${topic.toLowerCase()} dengan contoh sederhana`,
  ];

  useEffect(() => {
    ask("");
    set(null);
  }, [mid]);

  return (
    <section className="panel">
      <h2>
        <MessageCircle /> Tanya Asisten EduAble
      </h2>
      <p className="sub">
        Tanyakan konsep dari materi yang sedang kamu baca, pilih contoh
        pertanyaan, atau gunakan dikte suara Bahasa Indonesia.
      </p>
      <div className="prompt-chips" role="group" aria-label="Contoh pertanyaan">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="prompt-chip"
            onClick={() => ask(s)}
          >
            <Sparkles size={14} aria-hidden="true" />
            {s}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () =>
            set(
              await api("/materials/" + mid + "/assistant", "POST", {
                question: q,
              }),
            ),
          );
        }}
      >
        <label>
          Pertanyaanmu
          <textarea
            ref={inputRef}
            rows={3}
            required
            maxLength={450}
            value={q}
            onChange={(e) => ask(e.target.value)}
            placeholder="Ketik pertanyaanmu tentang materi ini…"
          />
          <small className="sub">{q.length}/450 karakter</small>
        </label>
        <SpeechDictationControls
          draft={q}
          maxLength={450}
          lessonId={mid}
          disabled={a.busy}
          onChangeDraft={ask}
          inputRef={inputRef}
        />
        <button className="primary" disabled={a.busy}>
          <Send />
          Kirim pertanyaan
        </button>
      </form>
      {a.feedback}
      {answer && (
        <div className="inset assistant-answer" role="status">
          <strong>
            {answer.grounded
              ? "Dijawab oleh Asisten EduAble (AI)"
              : "Asisten EduAble"}
          </strong>
          <p>{answer.answer}</p>
          <TtsAudioPlayer
            compact
            mid={mid}
            text={answer.answer}
            label="Baca jawaban"
          />
        </div>
      )}
    </section>
  );
}

function formatQuestionSpeech(
  index: number,
  question: string,
  options: string[],
): string {
  const trimmed = question.trim();
  const endPunct = trimmed.endsWith("?") ? "?" : ".";
  const cleanQ = trimmed
    .replace(/…|\.{3,}/g, "titik-titik")
    .replace(/\s+/g, " ")
    .replace(/[.?!]+$/, "");
  const choices = options
    .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`)
    .join(". ");
  return `Nomor ${index + 1}, ${cleanQ}${endPunct} ${choices}.`;
}

function Exercise({
  m,
  onCompleted,
}: {
  m: Data;
  onCompleted?: () => void;
}) {
  const { p } = usePrefs();
  const [answers, set] = useState<Record<number, number>>({}),
    [useMain, setUseMain] = useState(false),
    [result, show] = useState<Data | null>(() => m.last_result || null),
    a = useAction();
  const submissionIdRef = useRef(makeSubmissionId());

  const mainQs = (m.main_questions || m.questions) as [string, string[]][];
  const qs = (
    useMain && Array.isArray(m.main_questions) ? m.main_questions : m.questions
  ) as [string, string[]][];

  if (!qs.length) return null;

  const isExam = m.activity_type === "uts" || m.activity_type === "uas";
  const examLabel = m.activity_type === "uts" ? "UTS" : "UAS";
  const answeredCount = qs.filter((_, i) => answers[i] !== undefined).length;
  const explanations: string[] = Array.isArray(result?.explanations)
    ? result.explanations
    : [];

  function switchExerciseSet(nextMain: boolean) {
    setUseMain(nextMain);
    set({});
    show(null);
    submissionIdRef.current = makeSubmissionId();
  }

  return (
    <section className="panel">
      <div className="quiz-head-row">
        <div>
          <p className="eyebrow">
            {isExam
              ? `Ujian resmi · ${examLabel} (Terpisah dari progres modul)`
              : "Uji pemahaman · Pilihan ganda"}
          </p>
          <h2>
            {isExam
              ? m.activity_type === "uts"
                ? "Ujian Tengah Semester (Modul 1–6)"
                : "Ujian Akhir Semester (Modul 1–12)"
              : m.reinforcement && !useMain
                ? "Latihan penguatan"
                : "Latihan mandiri"}
          </h2>
        </div>
        <span className="chip quiz-count">
          {answeredCount}/{qs.length} soal terjawab
        </span>
      </div>

      {!isExam && m.reinforcement && Array.isArray(m.main_questions) && m.main_questions.length > 0 && (
        <div className="inset" style={{ marginBottom: "1rem" }}>
          <strong>Pilihan set latihan</strong>
          <p className="sub">
            {useMain
              ? `Kamu sedang membuka set latihan utama (${mainQs.length} soal).`
              : `Kamu mendapat latihan penguatan singkat. Kamu tetap bisa membuka set utama (${mainQs.length} soal) kapan saja.`}
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => switchExerciseSet(!useMain)}
          >
            {useMain
              ? "Kembali ke latihan penguatan"
              : `Buka latihan utama (${mainQs.length} soal)`}
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () => {
            const payload = await api("/materials/" + m.id + "/quiz", "POST", {
              answers: qs.map((_, i) => answers[i]),
              use_main: useMain,
              client_submission_id: submissionIdRef.current,
            });
            show(payload);
            onCompleted?.();
          });
        }}
      >
        {qs.map(([q, options], i) => (
          <fieldset className="practice-question" key={`${useMain}-${i}-${q}`}>
            <legend>
              {i + 1}. {q}
            </legend>
            <TtsAudioPlayer
              compact
              mid={m.id}
              text={formatQuestionSpeech(i, q, options)}
              label={"Bacakan soal " + (i + 1)}
            />
            {options.map((o, j) => {
              const letter = String.fromCharCode(65 + j);
              return (
                <label
                  className={
                    "option option-card" +
                    (answers[i] === j ? " is-selected" : "")
                  }
                  key={j}
                >
                  <input
                    type="radio"
                    name={"q" + i}
                    checked={answers[i] === j}
                    required
                    onChange={() => {
                      set({ ...answers, [i]: j });
                      show(null);
                      submissionIdRef.current = makeSubmissionId();
                    }}
                  />
                  <span className="option-letter">{letter}</span>
                  <span>{o}</span>
                </label>
              );
            })}
            {result && explanations[i] && (
              <p className="sub" style={{ marginTop: "0.5rem" }}>
                <strong>Pembahasan:</strong> {explanations[i]}
              </p>
            )}
          </fieldset>
        ))}
        <button className="primary" disabled={a.busy}>
          {isExam ? "Kirim jawaban ujian" : "Periksa jawaban"}
        </button>
      </form>
      {a.feedback}
      {result && (
        <div
          className={
            "score-banner " +
            (result.score >= 70 ? "is-great " : "is-encourage ") +
            (p.hearing_settings.visual_alerts ? "visual-alert" : "")
          }
          role="status"
        >
          <div className="score-banner-head">
            <span className="score-medal" aria-hidden="true">
              {result.score >= 70 ? <Award /> : <Star />}
            </span>
            <div>
              <strong>
                Skor {result.score} dari 100
                {isExam ? ` (${examLabel} percobaan ke-${result.attempts})` : ""}
              </strong>
              <p className="score-sub">
                {result.score >= 80
                  ? "Kerja bagus! Kamu memahami materi ini dengan baik."
                  : "Langkah yang baik! Tinjau kembali pembahasan di bawah setiap soal yang perlu diulangi."}
              </p>
            </div>
          </div>
          {Array.isArray(result.weak_modules) && result.weak_modules.length > 0 && (
            <p className="sub" style={{ marginTop: "0.5rem" }}>
              <strong>Topik yang perlu diulang:</strong> Modul{" "}
              {result.weak_modules.join(", Modul ")}.
            </p>
          )}
          <div className="score-chips">
            {result.correct.map((v: boolean, i: number) => (
              <span
                key={i}
                className={"chip " + (v ? "ok" : "retry")}
              >
                Soal {i + 1} {v ? "benar" : "perlu diulangi"}
              </span>
            ))}
          </div>
        </div>
      )}

      {isExam && Array.isArray(m.exam_history) && m.exam_history.length > 0 && (
        <div className="inset" style={{ marginTop: "1rem" }}>
          <strong>Riwayat percobaan {examLabel}</strong>
          <div className="coverage-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Percobaan</th>
                  <th scope="col">Skor</th>
                  <th scope="col">Topik diulang</th>
                </tr>
              </thead>
              <tbody>
                {m.exam_history.map((h: Data) => (
                  <tr key={h.id}>
                    <td>Ke-{h.attempt_number}</td>
                    <td>{h.score}%</td>
                    <td>
                      {Array.isArray(h.weak_modules) && h.weak_modules.length
                        ? "Modul " + h.weak_modules.join(", ")
                        : "Semua tercapai"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

function Content({
  m,
  offline,
  onCompleted,
}: {
  m: Data;
  offline: boolean;
  onCompleted?: () => void;
}) {
  const { p } = usePrefs(),
    v = p.visual_settings,
    h = p.hearing_settings,
    a = m.adaptations || {};
  const tone = subjectTone(m.subject);
  const text =
    h.simplified_text && a.simplified ? a.simplified : m.original_content;
  const image = useMedia(m.media_urls?.image),
    audio = useMedia(m.media_urls?.audio);
  const [time, tick] = useState(0);
  const caps = String(a.caption || "").split("\n");
  const parts = caps.map((s) => s.match(/^\[([\d.]+)-([\d.]+)\]\s*(.*)$/));
  const caption = parts.every(Boolean)
    ? parts
        .filter((x) => x && +x[1] <= time && +x[2] > time)
        .map((x) => x![3])
        .join(" ")
    : a.caption;
  const isExam = m.activity_type === "uts" || m.activity_type === "uas";

  useEffect(() => {
    return () => {
      pauseAllEduableAudio();
    };
  }, [m.id]);

  return (
    <>
      <AccessibilityToolbar simple={!!a.simplified} />
      <article className="panel reading">
        <div className="lesson-meta-row">
          <p className={"subject-pill tone-" + tone}>
            <BookOpen size={15} aria-hidden="true" />
            {m.subject} / {m.topic}
          </p>
          {m.grade && (
            <span className="chip">
              {m.level || inferItemLevel(m)} Kelas {m.grade} ·{" "}
              {isExam
                ? m.activity_type.toUpperCase()
                : m.module_number
                  ? `Modul ${m.module_number}`
                  : "Modul"}
            </span>
          )}
          {h.simplified_text && a.simplified && (
            <span className="chip">Teks sederhana · AI ditinjau guru</span>
          )}
        </div>
        <h1>{m.title}</h1>
        {m.learning_objective && (
          <div className="inset" style={{ marginBottom: "1rem" }}>
            <strong>Tujuan belajar</strong>
            <p style={{ margin: "0.25rem 0 0" }}>{m.learning_objective}</p>
            {m.cp_reference && (
              <small className="sub">Rujukan: {m.cp_reference}</small>
            )}
          </div>
        )}
        {String(text || "")
          .split("\n")
          .filter(Boolean)
          .map((x: string, i: number) => (
            <p key={i}>{x}</p>
          ))}
        {m.worked_example && (
          <div className="inset" style={{ margin: "1rem 0" }}>
            <strong>Contoh &amp; langkah penyelesaian</strong>
            <p style={{ margin: "0.25rem 0 0" }}>{m.worked_example}</p>
          </div>
        )}
        {!offline && (
          <TtsAudioPlayer mid={m.id} text={text} compact={!v.screen_reader} />
        )}
        {!isExam && <ModuleAnimation material={m} rate={p.speech_rate} />}
        {image.url && (
          <figure className="lesson-figure">
            <img
              className="lesson-image"
              src={image.url}
              alt={a.alt_text || "Ilustrasi materi " + m.title}
            />
            {v.auto_alt_text && a.alt_text && (
              <figcaption>
                <strong>Deskripsi gambar (AI)</strong>
                <p>{a.alt_text}</p>
                {!offline && (
                  <TtsAudioPlayer
                    compact
                    mid={m.id}
                    text={a.alt_text}
                    label="Bacakan deskripsi"
                  />
                )}
              </figcaption>
            )}
          </figure>
        )}
        <Notice error>{image.error || audio.error}</Notice>
        {audio.url && (
          <div>
            <h2>
              <Headphones /> Rekaman guru
            </h2>
            {isDemoRecording(m.media_urls.audio) && a.caption ? (
              <TeacherNarrationPlayer
                caption={a.caption}
                fallbackUrl={audio.url}
                onTimeChange={tick}
              />
            ) : (
              <SyncedNativeAudio
                src={audio.url}
                ariaLabel="Rekaman penjelasan guru"
                onTimeUpdate={tick}
              />
            )}
          </div>
        )}
        {h.auto_caption && a.caption && (
          <div className="inset lesson-caption" style={{ fontSize: h.caption_size + "rem" }}>
            <strong>Teks keterangan (AI)</strong>
            <p>{caption || "Menunggu segmen rekaman…"}</p>
          </div>
        )}
        {h.written_summary && a.summary && (
          <aside className="summary">
            <strong>
              Ringkasan tertulis <AI />
            </strong>
            <p>{a.summary}</p>
          </aside>
        )}
        {m.progress?.recommendation && (
          <p className="notice">
            <CheckCircle2 /> Saran guru · {m.progress.recommendation}
          </p>
        )}
      </article>
      {!offline && (
        <>
          <Exercise m={m} onCompleted={onCompleted} />
          <Assistant mid={m.id} topic={m.topic} title={m.title} />
        </>
      )}
    </>
  );
}

type LevelChoice = "SD" | "SMP";

interface CatalogContext {
  level: LevelChoice | null;
  grade: number | null;
  subjectKey: string | null;
  variantKey: string | null;
}

const EMPTY_CTX: CatalogContext = {
  level: null,
  grade: null,
  subjectKey: null,
  variantKey: null,
};

function inferItemLevel(item?: Data): LevelChoice {
  if (
    item &&
    (String(item.level || "").toUpperCase() === "SMP" ||
      String(item.subject || "").toUpperCase().startsWith("SMP "))
  ) {
    return "SMP";
  }
  return "SD";
}

function inferItemSubjectKey(item?: Data): string {
  if (item?.subject_key) return String(item.subject_key);
  const raw = String(item?.subject || "")
    .replace(/^(SD|SMP)\s*·\s*(Kelas\s*\d+\s*·\s*)?/i, "")
    .trim()
    .toLowerCase();
  if (raw.includes("ipas")) return "ipas";
  if (raw.includes("ipa")) return inferItemLevel(item) === "SMP" ? "ipa" : "ipas";
  if (raw.includes("ips")) return "ips";
  if (raw.includes("matematika")) return "matematika";
  if (raw.includes("indonesia")) return "bahasa_indonesia";
  return raw.replace(/[^a-z0-9]+/g, "_");
}

function itemOrderWeight(item: Data): number {
  const act = item.activity_type || "module";
  const mod = Number(item.module_number || 99);
  if (act === "uts") return 6.5;
  if (act === "uas") return 12.5;
  return mod;
}

function requirementBadgeLabel(status?: string): string {
  switch (status) {
    case "wajib":
      return "Mapel Wajib";
    case "wajib_cabang":
      return "Cabang Pilihan";
    case "wajib_varian":
      return "Varian Agama";
    case "pilihan":
      return "Mapel Pilihan";
    case "pilihan_daerah":
      return "Muatan Daerah";
    case "khusus_inklusi":
      return "Program Khusus";
    default:
      return "Mata Pelajaran";
  }
}

export function StudentLearningPage({ user, id }: { user: User; id?: number }) {
  const cacheListKey = "eduable.v2.lesson." + user.id;
  const ctxKey = "eduable.v2.ctx." + user.id;

  const [list, setList] = useState<Data[]>([]),
    [matrix, setMatrix] = useState<Data[]>([]),
    [detail, setDetail] = useState<Data | null>(null),
    [detailErr, setDetailErr] = useState(""),
    [ctx, setCtxState] = useState<CatalogContext>(() => {
      try {
        const parsed = JSON.parse(sessionStorage.getItem(ctxKey) || "null");
        if (parsed && (parsed.level === "SD" || parsed.level === "SMP")) {
          const g = parsed.grade ? Number(parsed.grade) : null;
          const validGrade =
            g === null
              ? null
              : parsed.level === "SMP"
                ? g >= 7 && g <= 9
                  ? g
                  : null
                : g >= 1 && g <= 6
                  ? g
                  : null;
          return {
            level: parsed.level,
            grade: validGrade,
            subjectKey: validGrade ? parsed.subjectKey || null : null,
            variantKey: validGrade ? parsed.variantKey || null : null,
          };
        }
      } catch {}
      return EMPTY_CTX;
    }),
    [ver, refresh] = useState(0),
    [err, setErr] = useState(""),
    [offline, setOffline] = useState(false),
    [loading, setLoading] = useState(true),
    [detailLoading, setDetailLoading] = useState(false);

  function updateContext(next: CatalogContext, targetHash?: string) {
    setCtxState(next);
    if (next.level) sessionStorage.setItem(ctxKey, JSON.stringify(next));
    else sessionStorage.removeItem(ctxKey);
    if (targetHash !== undefined) location.hash = targetHash;
  }

  // Load summary catalog & curriculum matrix
  useEffect(() => {
    let active = true;
    if (!list.length) setLoading(true);
    setErr("");
    Promise.all([
      api("/materials"),
      api("/matrix").catch(() => []),
    ])
      .then(([materialsData, matrixData]) => {
        if (!active) return;
        setList(Array.isArray(materialsData) ? materialsData : []);
        setMatrix(Array.isArray(matrixData) ? matrixData : []);
        setOffline(false);
        try {
          sessionStorage.setItem(cacheListKey, JSON.stringify(materialsData));
        } catch {}
      })
      .catch((e) => {
        if (!active) return;
        let cached: Data[] = [];
        try {
          const exp = JSON.parse(atob(credentials().split(".")[1])).exp;
          if (exp > Date.now() / 1000) {
            cached = JSON.parse(sessionStorage.getItem(cacheListKey) || "[]");
          }
        } catch {}
        if (!(e instanceof ApiError) && cached.length) {
          setList(cached);
          setOffline(true);
        } else {
          setErr(e.message || "Gagal memuat katalog.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cacheListKey, ver]);

  // Load full detail on demand when opening #belajar/:id (and sync context!)
  useEffect(() => {
    let active = true;
    setDetail(null);
    setDetailErr("");
    if (!id) {
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    const detailCacheKey = `eduable.detail.${user.id}.${id}`;
    api("/materials/" + id)
      .then((item) => {
        if (!active) return;
        setDetail(item);
        try {
          sessionStorage.setItem(detailCacheKey, JSON.stringify(item));
        } catch {}
        const itemLevel = inferItemLevel(item);
        const synced: CatalogContext = {
          level: itemLevel,
          grade: item.grade ?? null,
          subjectKey: inferItemSubjectKey(item),
          variantKey: item.variant_key || "default",
        };
        setCtxState(synced);
        sessionStorage.setItem(ctxKey, JSON.stringify(synced));
      })
      .catch((e) => {
        if (!active) return;
        try {
          const cachedDetail = JSON.parse(
            sessionStorage.getItem(detailCacheKey) || "null",
          );
          if (!(e instanceof ApiError) && cachedDetail?.id === id) {
            setDetail(cachedDetail);
            setOffline(true);
            return;
          }
        } catch {}
        setDetailErr(
          e instanceof ApiError && e.status === 404
            ? "Materi dengan ID tersebut tidak ditemukan atau belum diterbitkan."
            : e.message || "Materi belum dapat dibuka.",
        );
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user.id, ctxKey, ver]);

  if (loading) return <Busy />;
  if (err) return <Notice error>{err}</Notice>;

  const sdModules = list.filter(
    (x) => inferItemLevel(x) === "SD" && (x.activity_type || "module") === "module",
  );
  const smpModules = list.filter(
    (x) => inferItemLevel(x) === "SMP" && (x.activity_type || "module") === "module",
  );
  const sdDone = sdModules.filter((x) => (x.progress?.attempts ?? 0) > 0).length;
  const smpDone = smpModules.filter((x) => (x.progress?.attempts ?? 0) > 0).length;

  // Determine active context items cleanly (NEVER falls back to whole list when empty!)
  const filteredItems = (() => {
    if (!ctx.level) return [];
    return list
      .filter((x) => {
        if (inferItemLevel(x) !== ctx.level) return false;
        if (ctx.grade !== null && x.grade !== ctx.grade) return false;
        if (ctx.subjectKey && inferItemSubjectKey(x) !== ctx.subjectKey)
          return false;
        if (
          ctx.variantKey &&
          (x.variant_key || "default") !== ctx.variantKey
        )
          return false;
        return true;
      })
      .sort((a, b) => itemOrderWeight(a) - itemOrderWeight(b));
  })();

  const scopedModules = filteredItems.filter(
    (x) => (x.activity_type || "module") === "module",
  );
  const scopedModulesDone = scopedModules.filter(
    (x) => (x.progress?.attempts ?? 0) > 0,
  ).length;
  const scopedPct = scopedModules.length
    ? Math.round((scopedModulesDone / scopedModules.length) * 100)
    : 0;
  const overallDone = sdDone + smpDone;
  const overallCount = sdModules.length + smpModules.length;

  const selectedMatrixEntry =
    ctx.level && ctx.grade && ctx.subjectKey
      ? matrix.find(
          (m) =>
            m.level === ctx.level &&
            Number(m.grade) === Number(ctx.grade) &&
            m.subject_key === ctx.subjectKey &&
            (m.variant_key || "default") === (ctx.variantKey || "default"),
        )
      : undefined;

  const contextBreadcrumb = ctx.level
    ? [
        ctx.level,
        ctx.grade ? `Kelas ${ctx.grade}` : null,
        selectedMatrixEntry
          ? selectedMatrixEntry.variant_label
            ? `${selectedMatrixEntry.subject_name} (${selectedMatrixEntry.variant_label})`
            : selectedMatrixEntry.subject_name
          : ctx.subjectKey
            ? ctx.subjectKey.replace(/_/g, " ")
            : null,
      ]
        .filter(Boolean)
        .join(" / ")
    : "";

  const inScopedCatalog = Boolean(ctx.level && ctx.grade && ctx.subjectKey);
  const bannerDone = inScopedCatalog ? scopedModulesDone : overallDone;
  const bannerTotal = inScopedCatalog ? scopedModules.length : overallCount;
  const bannerPct = inScopedCatalog
    ? scopedPct
    : overallCount
      ? Math.round((overallDone / overallCount) * 100)
      : 0;

  const welcomeBanner = (
    <section className="student-welcome" aria-label="Ringkasan progres belajar">
      <div className="student-welcome-copy">
        <p className="eyebrow">
          <Sparkles size={15} aria-hidden="true" /> Ruang Belajar Inklusif
        </p>
        <strong>Halo, {user.full_name}! Siap belajar hari ini?</strong>
        <p className="sub">
          {inScopedCatalog
            ? bannerTotal > 0
              ? `${bannerDone} dari ${bannerTotal} modul pada ${contextBreadcrumb} sudah dikerjakan (UTS/UAS dihitung terpisah).`
              : `Konteks aktif: ${contextBreadcrumb}.`
            : `Progres Modul SD ${sdDone}/${sdModules.length} · Progres Modul SMP ${smpDone}/${smpModules.length}.`}
        </p>
      </div>
      <div className="student-progress-box">
        <div className="progress-label-row">
          <span className="progress-title">
            <Star size={15} aria-hidden="true" />{" "}
            {inScopedCatalog ? `Progres Modul (${contextBreadcrumb})` : "Progres Modul"}
          </span>
          <strong>
            {bannerDone}/{bannerTotal} modul
          </strong>
        </div>
        <div
          className="track warm"
          role="progressbar"
          aria-valuenow={bannerPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase modul yang telah dikerjakan"
        >
          <i style={{ width: bannerPct + "%" }} />
        </div>
      </div>
    </section>
  );

  // Unknown / Unpublished ID error state (never falls back to item 0!)
  if (id && !detailLoading && detailErr) {
    return (
      <div className="page-stack">
        {welcomeBanner}
        <section className="panel" role="alert">
          <h1>Materi tidak ditemukan</h1>
          <p className="sub">{detailErr}</p>
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => updateContext(EMPTY_CTX, "belajar")}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke katalog
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (id && (detailLoading || !detail)) {
    return <Busy />;
  }

  // Stage 1: Pick SD vs SMP
  if (!id && !ctx.level) {
    return (
      <div className="page-stack">
        {offline && (
          <Notice>
            Mode luring aktif. Hanya materi yang sudah kamu buka sebelumnya yang
            dapat diakses saat luring.
          </Notice>
        )}
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-level-title">
          <p className="eyebrow">
            <Layers3 size={15} aria-hidden="true" /> Langkah 1 · Pilih Jenjang
          </p>
          <h1 id="pick-level-title" className="stage-title">
            Pilih jenjang belajarmu terlebih dahulu
          </h1>
          <p className="sub">
            Modul SD (Kelas 1–6) dan SMP (Kelas 7–9) dipisah rapi per jenjang, kelas,
            serta mata pelajaran. Progres modul dan nilai UTS/UAS tersimpan ke akunmu.
          </p>
          <div className="level-gate-grid">
            <button
              type="button"
              className="role-card tone-card-peach"
              onClick={() =>
                updateContext({
                  level: "SD",
                  grade: null,
                  subjectKey: null,
                  variantKey: null,
                })
              }
            >
              <div className="role-card-top">
                <span className="icon-count-wrap">
                  <span className="tile-icon peach" aria-hidden="true">
                    <GraduationCap />
                  </span>
                  <span className="icon-count-badge" aria-hidden="true">
                    {sdModules.length}
                  </span>
                </span>
                <span className="role-badge peach">
                  {sdDone > 0
                    ? `${sdDone}/${sdModules.length} selesai`
                    : `6 kelas · ${sdModules.length} modul`}
                </span>
              </div>
              <strong>Jenjang SD (Kelas 1–6)</strong>
              <span className="role-desc">
                Pilih kelas 1 sampai 6 lalu mata pelajaran dengan 12 modul per tahun
                ditambah UTS &amp; UAS.
              </span>
              <span className="role-cta">
                Masuk Modul SD <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="role-card tone-card-lilac"
              onClick={() =>
                updateContext({
                  level: "SMP",
                  grade: null,
                  subjectKey: null,
                  variantKey: null,
                })
              }
            >
              <div className="role-card-top">
                <span className="icon-count-wrap">
                  <span className="tile-icon lilac" aria-hidden="true">
                    <BookOpen />
                  </span>
                  <span className="icon-count-badge" aria-hidden="true">
                    {smpModules.length}
                  </span>
                </span>
                <span className="role-badge lilac">
                  {smpDone > 0
                    ? `${smpDone}/${smpModules.length} selesai`
                    : `3 kelas · ${smpModules.length} modul`}
                </span>
              </div>
              <strong>Jenjang SMP (Kelas 7–9)</strong>
              <span className="role-desc">
                Pilih kelas 7 sampai 9 (Fase D): mapel wajib, Informatika, Koding &amp; KA, Seni, dan Prakarya dengan 12 modul + UTS &amp; UAS.
              </span>
              <span className="role-cta">
                Masuk Modul SMP <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Stage 2A: Pick Class Grade (SD 1–6 or SMP 7–9)
  if (!id && !ctx.grade) {
    const isSmp = ctx.level === "SMP";
    const gradeOptions = isSmp ? [7, 8, 9] : [1, 2, 3, 4, 5, 6];
    const levelAllItems = list.filter((m) => inferItemLevel(m) === ctx.level);
    const otherLevel: LevelChoice = isSmp ? "SD" : "SMP";
    return (
      <div className="page-stack">
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-grade-title">
          <div className="catalog-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                Langkah 2 · Pilih Kelas {ctx.level}
              </p>
              <h1 id="pick-grade-title" className="stage-title">
                {isSmp ? "Pilih kelas 7 sampai 9" : "Pilih kelas 1 sampai 6"}
              </h1>
            </div>
            <div className="actions" style={{ margin: 0 }}>
              <button
                type="button"
                className="secondary"
                onClick={() => updateContext(EMPTY_CTX, "belajar")}
              >
                <ArrowLeft size={16} aria-hidden="true" /> Ganti jenjang
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  updateContext({
                    level: otherLevel,
                    grade: null,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                Pindah ke {otherLevel}
              </button>
            </div>
          </div>
          <div className="grade-grid">
            {gradeOptions.map((g) => {
              const gItems = levelAllItems.filter((m) => Number(m.grade) === g);
              const gMods = gItems.filter(
                (m) => (m.activity_type || "module") === "module",
              );
              const gExams = gItems.filter(
                (m) => m.activity_type === "uts" || m.activity_type === "uas",
              );
              const gDone = gMods.filter((m) => (m.progress?.attempts ?? 0) > 0).length;
              const offeredSubjects = matrix.filter(
                (entry) =>
                  entry.level === ctx.level &&
                  Number(entry.grade) === g &&
                  entry.availability_status === "published",
              ).length;
              const gradeDesc = isSmp
                ? g === 7
                  ? "Fase D Kelas 7: pondasi SMP, IPA, IPS, Informatika, & pilihan Koding KA."
                  : g === 8
                    ? "Fase D Kelas 8: pendalaman Sains, Bahasa, Sosial, Seni, Prakarya & Koding KA."
                    : "Fase D Kelas 9: sintesis literasi, numerasi, proyek akhir, & Koding KA."
                : g <= 2
                  ? "Fase A: penguatan literasi, numerasi, dan karakter."
                  : g <= 4
                    ? "Fase B: IPAS mandiri & Bahasa Inggris transisi."
                    : "Fase C: IPAS, Bahasa Inggris & pilihan Koding KA.";
              return (
                <button
                  key={g}
                  type="button"
                  className={`role-card ${isSmp ? "tone-card-lilac" : "tone-card-peach"}`}
                  onClick={() =>
                    updateContext({
                      level: ctx.level,
                      grade: g,
                      subjectKey: null,
                      variantKey: null,
                    })
                  }
                >
                  <div className="role-card-top">
                    <span className="icon-count-wrap">
                      <span
                        className={`tile-icon ${isSmp ? "lilac" : "peach"}`}
                        aria-hidden="true"
                      >
                        <BookOpen />
                      </span>
                      <span className="icon-count-badge" aria-hidden="true">
                        {gMods.length}
                      </span>
                    </span>
                    <span className={`role-badge ${isSmp ? "lilac" : "peach"}`}>
                      {gMods.length} modul · {offeredSubjects || "Aktif"} mapel
                    </span>
                  </div>
                  <strong>
                    Kelas {g} {ctx.level}
                  </strong>
                  <span className="role-desc">
                    {gradeDesc} ({gMods.length} modul + {gExams.length} ujian
                    {gDone > 0 ? `, selesai ${gDone}/${gMods.length}` : ""})
                  </span>
                  <span className="role-cta">
                    Pilih Kelas {g} <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Stage 2B (Grade picked): Pick Subject & Variant grouped cleanly by type
  if (!id && ctx.grade && !ctx.subjectKey) {
    const gradeAnimation = Object.values(lessons).find((lesson) => lesson.grade === ctx.grade);
    const animatedModule = gradeAnimation && list.find((item) =>
      item.activity_type === "module" && Number(item.grade) === ctx.grade &&
      Number(item.module_number) === gradeAnimation.module &&
      item.subject_key === gradeAnimation.subject.toLowerCase());
    const gradeEntries = matrix.filter(
      (entry) => entry.level === ctx.level && Number(entry.grade) === ctx.grade,
    );
    const subjectGroups: Array<{ title: string; subtitle: string; entries: Data[] }> = [
      {
        title: "Mata Pelajaran Inti & Wajib",
        subtitle: "Materi inti nasional terpisah rapi sesuai mata pelajaran masing-masing.",
        entries: gradeEntries.filter((e) => e.requirement_status === "wajib"),
      },
      {
        title: "Pendidikan Agama (Terbit) & Mapel Pilihan",
        subtitle: "Agama Islam terbit dan mata pelajaran pilihan Koding & Kecerdasan Artifisial.",
        entries: gradeEntries.filter(
          (e) =>
            (e.subject_key === "pendidikan_agama" &&
              e.availability_status === "published") ||
            e.requirement_status === "pilihan",
        ),
      },
      {
        title: "Seni Budaya & Prakarya (Per Cabang)",
        subtitle: "Setiap cabang seni dan prakarya memiliki paket modul dan ujiannya sendiri.",
        entries: gradeEntries.filter((e) => e.requirement_status === "wajib_cabang"),
      },
      {
        title: "Varian Agama Lain, Muatan Daerah & Program Khusus",
        subtitle: "Slot kurikulum sekolah yang menunggu unggahan resmi dari guru pengampu.",
        entries: gradeEntries.filter(
          (e) =>
            e.requirement_status !== "wajib" &&
            e.requirement_status !== "wajib_cabang" &&
            e.requirement_status !== "pilihan" &&
            !(
              e.subject_key === "pendidikan_agama" &&
              e.availability_status === "published"
            ),
        ),
      },
    ].filter((group) => group.entries.length > 0);

    const renderSubjectCard = (entry: Data) => {
      const variant = entry.variant_key || "default";
      const itemsForSubject = list.filter(
        (x) =>
          inferItemLevel(x) === ctx.level &&
          Number(x.grade) === ctx.grade &&
          inferItemSubjectKey(x) === entry.subject_key &&
          (x.variant_key || "default") === variant,
      );
      const modsCount = itemsForSubject.filter(
        (x) => (x.activity_type || "module") === "module",
      ).length;
      const examsCount = itemsForSubject.filter(
        (x) => x.activity_type === "uts" || x.activity_type === "uas",
      ).length;
      const doneCount = itemsForSubject.filter(
        (x) =>
          (x.activity_type || "module") === "module" &&
          (x.progress?.attempts ?? 0) > 0,
      ).length;
      const tone = subjectTone(entry.subject_name);
      const labelTitle = entry.variant_label
        ? `${entry.subject_name} (${entry.variant_label})`
        : entry.subject_name;
      return (
        <button
          key={entry.stable_key}
          type="button"
          className={"module-card tone-card-" + tone}
          style={{ textAlign: "left" }}
          onClick={() =>
            updateContext({
              level: ctx.level,
              grade: ctx.grade,
              subjectKey: entry.subject_key,
              variantKey: variant,
            })
          }
        >
          <div className="module-card-top">
            <span className="icon-count-wrap">
              <span
                className={"tile-icon " + toneToTileColor[tone]}
                aria-hidden="true"
              >
                <BookOpen />
              </span>
              <span className="icon-count-badge" aria-hidden="true">
                {modsCount}
              </span>
            </span>
            <div className="actions" style={{ margin: 0, gap: "0.35rem" }}>
              <span className={"subject-pill tone-" + tone}>
                {requirementBadgeLabel(entry.requirement_status)}
              </span>
              {doneCount > 0 ? (
                <span className="lesson-star">
                  {doneCount}/{modsCount} modul
                </span>
              ) : (
                <span className="chip">
                  {modsCount > 0
                    ? `${modsCount} modul + ${examsCount || 2} ujian`
                    : entry.availability_status === "integrated"
                      ? "Terintegrasi"
                      : entry.availability_status === "not_applicable"
                        ? "Belum ditawarkan"
                        : "Menunggu sumber"}
                </span>
              )}
            </div>
          </div>
          <h2 style={{ fontSize: "1.12rem", margin: "0.35rem 0" }}>
            {labelTitle}
          </h2>
          <p className="sub" style={{ margin: 0, fontSize: "0.88rem" }}>
            {modsCount > 0
              ? `${modsCount} modul tahunan, UTS setelah modul 6, UAS setelah modul 12.`
              : entry.transition_note ||
                "Menunggu unggahan materi terverifikasi dari sekolah/guru pengampu."}
          </p>
        </button>
      );
    };

    return (
      <div className="page-stack">
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-subject-title">
          <div className="catalog-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                {ctx.level} / Kelas {ctx.grade} · Langkah 3 · Pilih Mata Pelajaran
              </p>
              <h1 id="pick-subject-title" className="stage-title">
                Mata Pelajaran Kelas {ctx.grade} {ctx.level}
              </h1>
            </div>
            <div className="actions" style={{ margin: 0 }}>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  updateContext({
                    level: ctx.level,
                    grade: null,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                <ArrowLeft size={16} aria-hidden="true" /> Ganti kelas
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => updateContext(EMPTY_CTX, "belajar")}
              >
                Ganti jenjang
              </button>
            </div>
          </div>

          {gradeAnimation && animatedModule && (
            <div className="edu-featured-module">
              <div><strong>{gradeAnimation.name}</strong>
                <p>{gradeAnimation.subject} · Modul {gradeAnimation.module} · {animatedModule.question_count} soal latihan</p>
              </div>
              <a className="secondary" href={"#belajar/" + animatedModule.id}>Buka modul animasi <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
          )}
          {!gradeEntries.length ? (
            <div className="inset">
              <p>Belum ada materi untuk pilihan ini.</p>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  updateContext({
                    level: ctx.level,
                    grade: null,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                Kembali pilih kelas
              </button>
            </div>
          ) : (
            subjectGroups.map((group) => {
              const groupModulesCount = group.entries.reduce((sum, entry) => {
                const variant = entry.variant_key || "default";
                const count = list.filter(
                  (x) =>
                    inferItemLevel(x) === ctx.level &&
                    Number(x.grade) === ctx.grade &&
                    inferItemSubjectKey(x) === entry.subject_key &&
                    (x.variant_key || "default") === variant &&
                    (x.activity_type || "module") === "module",
                ).length;
                return sum + count;
              }, 0);
              return (
                <section key={group.title} className="subject-group-section">
                  <div className="subject-group-head">
                    <h2>{group.title}</h2>
                    <span className="chip">
                      {group.entries.length} mapel · {groupModulesCount} modul
                    </span>
                  </div>
                  <p className="sub" style={{ margin: "0 0 0.65rem" }}>
                    {group.subtitle}
                  </p>
                  <div className="subject-grid">
                    {group.entries.map(renderSubjectCard)}
                  </div>
                </section>
              );
            })
          )}
        </section>
      </div>
    );
  }

  // Stage 2C: Filtered List of Modules (1-12) & Separate Exams Section (UTS/UAS)
  if (!id) {
    const utsItem = filteredItems.find((x) => x.activity_type === "uts");
    const uasItem = filteredItems.find((x) => x.activity_type === "uas");
    const examItems = filteredItems.filter(
      (x) => x.activity_type === "uts" || x.activity_type === "uas",
    );
    return (
      <div className="page-stack">
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-module-title">
          <div className="catalog-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                Konteks Aktif · {contextBreadcrumb}
              </p>
              <h1 id="pick-module-title" className="stage-title">
                {contextBreadcrumb}
              </h1>
            </div>
            <div className="actions" style={{ margin: 0 }}>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  updateContext({
                    level: ctx.level,
                    grade: ctx.grade,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                <ArrowLeft size={16} aria-hidden="true" /> Ganti pelajaran
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  updateContext({
                    level: ctx.level,
                    grade: null,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                Ganti kelas
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => updateContext(EMPTY_CTX, "belajar")}
              >
                Ganti jenjang
              </button>
            </div>
          </div>

          {(utsItem || uasItem) && (
            <div className="inset" style={{ marginBottom: "1rem" }}>
              <strong>Ringkasan Ujian (terpisah dari progres {scopedModulesDone}/{scopedModules.length} modul)</strong>
              <div className="actions" style={{ marginTop: "0.45rem" }}>
                {utsItem && (
                  <a href={"#belajar/" + utsItem.id} className="secondary">
                    <ClipboardCheck size={16} aria-hidden="true" /> UTS:{" "}
                    {utsItem.progress?.attempts
                      ? `Skor ${utsItem.progress.quiz_score}% (${utsItem.progress.attempts}×)`
                      : "Belum dikerjakan"}
                  </a>
                )}
                {uasItem && (
                  <a href={"#belajar/" + uasItem.id} className="secondary">
                    <ClipboardCheck size={16} aria-hidden="true" /> UAS:{" "}
                    {uasItem.progress?.attempts
                      ? `Skor ${uasItem.progress.quiz_score}% (${uasItem.progress.attempts}×)`
                      : "Belum dikerjakan"}
                  </a>
                )}
              </div>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="inset">
              <strong>Belum ada materi untuk pilihan ini</strong>
              <p className="sub">
                {selectedMatrixEntry?.missing_source_note ||
                  selectedMatrixEntry?.transition_note ||
                  "Belum ada materi terbit untuk kombinasi kelas dan mata pelajaran ini."}
              </p>
              <button
                type="button"
                className="primary"
                onClick={() =>
                  updateContext({
                    level: ctx.level,
                    grade: ctx.grade,
                    subjectKey: null,
                    variantKey: null,
                  })
                }
              >
                Kembali ke pilihan sebelumnya
              </button>
            </div>
          ) : (
            <>
              <div className="subject-group-section">
                <div className="subject-group-head">
                  <h2>Modul Belajar</h2>
                  <span className="chip">{scopedModules.length} modul</span>
                </div>
                <div className="module-catalog-cards">
                  {scopedModules.map((item) => {
                    const tone = subjectTone(item.subject);
                    const score =
                      (item.progress?.attempts ?? 0) > 0
                        ? item.progress?.quiz_score ?? item.progress?.completion_pct
                        : null;
                    return (
                      <a
                        key={item.id}
                        href={"#belajar/" + item.id}
                        className={"module-card tone-card-" + tone}
                      >
                        <div className="module-card-top">
                          <span className="icon-count-wrap">
                            <span
                              className={"tile-icon " + toneToTileColor[tone]}
                              aria-hidden="true"
                            >
                              <BookOpen />
                            </span>
                            <span className="icon-count-badge" aria-hidden="true">
                              {item.module_number || "M"}
                            </span>
                          </span>
                          <div className="actions" style={{ margin: 0, gap: "0.35rem" }}>
                            <span className={"subject-pill tone-" + tone}>
                              {item.module_number
                                ? `Modul ${item.module_number}`
                                : item.subject}
                            </span>
                            {score != null && (
                              <span
                                className="lesson-star"
                                aria-label={"Skor " + score + " persen"}
                              >
                                ★ {score}%
                              </span>
                            )}
                          </div>
                        </div>
                        <h2>{item.title}</h2>
                        <p className="sub" style={{ margin: 0 }}>
                          {item.topic} · {Math.min(item.question_count ?? 3, 3)} soal pilihan ganda · Animasi
                        </p>
                        <span className="role-cta">
                          Buka modul <ArrowRight size={16} aria-hidden="true" />
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>

              {examItems.length > 0 && (
                <div className="subject-group-section">
                  <div className="subject-group-head">
                    <h2>Ujian Tengah &amp; Akhir Semester</h2>
                    <span className="chip">{examItems.length} ujian</span>
                  </div>
                  <div className="module-catalog-cards">
                    {examItems.map((item) => {
                      const tone = subjectTone(item.subject);
                      const score =
                        (item.progress?.attempts ?? 0) > 0
                          ? item.progress?.quiz_score ?? item.progress?.completion_pct
                          : null;
                      return (
                        <a
                          key={item.id}
                          href={"#belajar/" + item.id}
                          className={"module-card tone-card-" + tone + " exam-card"}
                        >
                          <div className="module-card-top">
                            <span className="icon-count-wrap">
                              <span
                                className={"tile-icon " + toneToTileColor[tone]}
                                aria-hidden="true"
                              >
                                <ClipboardCheck />
                              </span>
                              <span className="icon-count-badge" aria-hidden="true">
                                {item.activity_type.toUpperCase()}
                              </span>
                            </span>
                            <div className="actions" style={{ margin: 0, gap: "0.35rem" }}>
                              <span className={"subject-pill tone-" + tone}>
                                {item.activity_type.toUpperCase()}
                              </span>
                              {score != null && (
                                <span
                                  className="lesson-star"
                                  aria-label={"Skor " + score + " persen"}
                                >
                                  ★ {score}%
                                </span>
                              )}
                            </div>
                          </div>
                          <h2>{item.title}</h2>
                          <p className="sub" style={{ margin: 0 }}>
                            {item.topic} · {item.question_count || 12} soal pilihan ganda
                          </p>
                          <span className="role-cta">
                            Buka ujian <ArrowRight size={16} aria-hidden="true" />
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    );
  }

  // Stage 3: Detail Page (#belajar/:id) using synced context & summary list for Prev/Next
  if (!detail) return <Busy />;
  const currentList: Data[] = filteredItems.length ? filteredItems : [detail];
  const index = currentList.findIndex((x) => x.id === detail.id);

  return (
    <div className="page-stack">
      {offline && (
        <Notice>
          Mode luring. Kamu sedang membuka materi tersimpan untuk paket ini.
        </Notice>
      )}
      {welcomeBanner}
      <section className="panel" aria-label={"Navigasi konteks " + contextBreadcrumb}>
        <div className="catalog-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
              Konteks Belajar · {contextBreadcrumb}
            </p>
            <strong>
              {currentList.length} item dalam urutan ({scopedModules.length} modul
              {currentList.some((x) => x.activity_type === "uts") ? " + UTS/UAS" : ""})
            </strong>
          </div>
          <div className="actions" style={{ margin: 0 }}>
            <button
              type="button"
              className="secondary"
              onClick={() => (location.hash = "belajar")}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke daftar
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => updateContext(EMPTY_CTX, "belajar")}
            >
              Ganti jenjang
            </button>
          </div>
        </div>
        <div className="lesson-catalog-grid">
          {currentList.map((item) => {
            const current = item.id === detail.id;
            const tone = subjectTone(item.subject);
            const isExam =
              item.activity_type === "uts" || item.activity_type === "uas";
            const score =
              (item.progress?.attempts ?? 0) > 0
                ? item.progress?.quiz_score ?? item.progress?.completion_pct
                : null;
            return (
              <a
                key={item.id}
                href={"#belajar/" + item.id}
                className={
                  "lesson-pill tone-" +
                  tone +
                  (current ? " is-current" : "") +
                  (isExam ? " exam-card" : "")
                }
                aria-current={current ? "page" : undefined}
              >
                <span className={"lesson-dot tone-" + tone} aria-hidden="true" />
                <span className="lesson-pill-text">
                  {item.module_number && !isExam ? `${item.module_number}. ` : ""}
                  {item.title}
                </span>
                {score != null && (
                  <span
                    className="lesson-star"
                    aria-label={"Skor " + score + " persen"}
                  >
                    ★ {score}%
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </section>

      <Content
        key={detail.id}
        m={detail}
        offline={offline}
        onCompleted={() => refresh((n) => n + 1)}
      />

      <nav className="panel pager" aria-label="Urutan materi">
        {index > 0 ? (
          <a href={"#belajar/" + currentList[index - 1].id}>Sebelumnya</a>
        ) : (
          <span />
        )}
        <span>
          Urutan {index >= 0 ? index + 1 : 1} dari {currentList.length} (
          {contextBreadcrumb})
        </span>
        {index >= 0 && index < currentList.length - 1 ? (
          <a href={"#belajar/" + currentList[index + 1].id}>Berikutnya</a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
