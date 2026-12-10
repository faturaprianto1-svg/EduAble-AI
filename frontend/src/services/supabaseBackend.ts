import { activeExerciseSet, MIN_MODULE_QUESTIONS, MAX_MODULE_QUESTIONS } from "./exerciseSet";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ApiError, type Data, type User } from "./types";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || "";
const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || "";

export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

const DEFAULT_VISUAL = {
  screen_reader: false,
  high_contrast: false,
  enlarge_text: false,
  auto_alt_text: true,
  braille_support: false,
};

const DEFAULT_HEARING = {
  auto_caption: false,
  written_summary: true,
  simplified_text: false,
  visual_alerts: true,
  caption_size: 1,
};

let clientInstance: SupabaseClient | null = null;

function sb(): SupabaseClient {
  if (!hasSupabase) {
    throw new ApiError("Konfigurasi Supabase belum tersedia.", 500);
  }
  if (!clientInstance) {
    clientInstance = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return clientInstance;
}

export async function signoutSupabase() {
  if (!hasSupabase) return;
  try {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
        localStorage.removeItem(k);
      }
    }
    await sb().auth.signOut({ scope: "local" });
  } catch {
    // Ignore client sign-out errors if storage already cleared.
  }
}

function toAnonEmail(identifier: string): string {
  const clean = identifier.trim().toLowerCase();
  return clean.includes("@") ? clean : `${clean}@anon.eduable.local`;
}

function normalizeUser(
  authUser: { id: string; email?: string; app_metadata?: Data; user_metadata?: Data },
  account?: Data | null,
): User {
  const username =
    account?.username ||
    authUser.user_metadata?.username ||
    String(authUser.email || "").split("@")[0] ||
    "pengguna";
  const role = account?.role || authUser.app_metadata?.role || "student";
  const fullName = account?.full_name || authUser.user_metadata?.full_name || username;
  return {
    id: authUser.id,
    role,
    class_id: null,
    full_name: fullName,
    email: authUser.email || `${username}@anon.eduable.local`,
    username,
  };
}

async function fetchUserProfile(authUser: {
  id: string;
  email?: string;
  app_metadata?: Data;
  user_metadata?: Data;
}): Promise<User> {
  const { data: account } = await sb()
    .from("user_accounts")
    .select("id, username, full_name, role")
    .eq("id", authUser.id)
    .maybeSingle();
  return normalizeUser(authUser, account);
}

async function requireUser(): Promise<User> {
  const {
    data: { session },
    error,
  } = await sb().auth.getSession();
  if (error || !session?.user) {
    throw new ApiError("Silakan masuk terlebih dahulu.", 401);
  }
  return fetchUserProfile(session.user);
}

function requireTeacher(user: User) {
  if (user.role !== "teacher" && user.role !== "gpk") {
    throw new ApiError("Akses khusus guru.", 403);
  }
}

function normalizeProfile(row: Data | null | undefined, userId: string | number): Data {
  return {
    user_id: userId,
    student_id: userId,
    font_scale: Number(row?.font_scale ?? 1) || 1,
    speech_rate: Number(row?.speech_rate ?? 1) || 1,
    visual_settings: { ...DEFAULT_VISUAL, ...(row?.visual_settings || {}) },
    hearing_settings: { ...DEFAULT_HEARING, ...(row?.hearing_settings || {}) },
  };
}

function validateQuestionsStrict(questions: unknown, requireBounds = false) {
  if (!Array.isArray(questions) || questions.length > 20) {
    throw new ApiError("Daftar soal tidak valid.", 422);
  }
  const seen = new Set<string>();
  for (const q of questions) {
    if (
      !Array.isArray(q) ||
      q.length < 3 ||
      typeof q[0] !== "string" ||
      !q[0].trim() ||
      q[0].length > 500 ||
      !Array.isArray(q[1]) ||
      q[1].length < 2 ||
      q[1].length > 6 ||
      q[1].some((opt) => typeof opt !== "string" || !opt.trim() || opt.length > 300) ||
      new Set(q[1].map((opt: string) => opt.trim().toLowerCase())).size !== q[1].length ||
      typeof q[2] !== "number" ||
      !Number.isInteger(q[2]) ||
      q[2] < 0 ||
      q[2] >= q[1].length
    ) {
      throw new ApiError("Soal latihan tidak valid atau kunci jawaban di luar opsi.", 422);
    }
    const stemKey = q[0].trim().toLowerCase();
    if (seen.has(stemKey)) {
      throw new ApiError("Tidak boleh ada soal identik dalam satu paket.", 422);
    }
    seen.add(stemKey);
  }
  if (requireBounds) {
    if (questions.length < MIN_MODULE_QUESTIONS || questions.length > MAX_MODULE_QUESTIONS) {
      throw new ApiError(`Bank soal memerlukan ${MIN_MODULE_QUESTIONS} sampai ${MAX_MODULE_QUESTIONS} soal.`, 422);
    }
  }
}

async function fetchAllPages<T = Data>(
  buildQuery: (from: number, to: number) => any,
): Promise<T[]> {
  const pageSize = 1000;
  const all: T[] = [];
  for (let offset = 0; offset < 5000; offset += pageSize) {
    const { data, error } = await buildQuery(offset, offset + pageSize - 1);
    if (error) throw error;
    const chunk = (data || []) as T[];
    all.push(...chunk);
    if (chunk.length < pageSize) break;
  }
  return all;
}

function formatLessonSummary(
  row: Data,
  isTeacher: boolean,
  progressRow?: Data,
  examRows?: Data[],
): Data {
  const out: Data = {
    id: Number(row.id),
    stable_key: row.stable_key || null,
    curriculum_version: row.curriculum_version || "KM-2025.1",
    level: row.level || (String(row.subject || "").toUpperCase().startsWith("SMP ") ? "SMP" : "SD"),
    grade: row.grade ?? null,
    subject_key: row.subject_key || "",
    variant_key: row.variant_key || "default",
    activity_type: row.activity_type || "module",
    module_number: row.module_number ?? null,
    exam_after_module: row.exam_after_module ?? null,
    learning_objective: row.learning_objective || "",
    cp_reference: row.cp_reference || "",
    needs_mapping: Boolean(row.needs_mapping),
    question_count: Number(row.question_count ?? 0),
    class_id: 1,
    teacher_id: row.teacher_id,
    title: row.title,
    subject: row.subject,
    topic: row.topic,
    status: row.status,
    updated_at: row.updated_at,
  };
  if (!isTeacher) {
    if (out.activity_type === "module") out.question_count = Math.min(MAX_MODULE_QUESTIONS, out.question_count);
    if (out.activity_type === "uts" || out.activity_type === "uas") {
      const sorted = [...(examRows || [])].sort((a, b) => (b.attempt_number || 0) - (a.attempt_number || 0));
      const latest = sorted[0];
      out.progress = latest
        ? {
            completion_pct: latest.score,
            quiz_score: latest.score,
            attempts: sorted.length,
            recommendation: "",
            weak_modules: latest.weak_modules || [],
          }
        : {};
    } else {
      out.progress = progressRow
        ? {
            completion_pct: progressRow.completion_pct,
            quiz_score: progressRow.quiz_score,
            attempts: progressRow.attempts,
            recommendation:
              progressRow.review_status === "approved"
                ? progressRow.teacher_override || progressRow.recommended_next_step || ""
                : "",
          }
        : {};
    }
  }
  return out;
}

function formatLessonForTeacher(row: Data): Data {
  return {
    id: Number(row.id),
    stable_key: row.stable_key || null,
    curriculum_version: row.curriculum_version || "KM-2025.1",
    level: row.level || "SD",
    grade: row.grade ?? null,
    subject_key: row.subject_key || "",
    variant_key: row.variant_key || "default",
    activity_type: row.activity_type || "module",
    module_number: row.module_number ?? null,
    exam_after_module: row.exam_after_module ?? null,
    learning_objective: row.learning_objective || "",
    cp_reference: row.cp_reference || "",
    worked_example: row.worked_example || "",
    needs_mapping: Boolean(row.needs_mapping),
    question_count: Number(row.question_count ?? (Array.isArray(row.questions) ? row.questions.length : 0)),
    class_id: 1,
    teacher_id: row.teacher_id,
    title: row.title,
    subject: row.subject,
    topic: row.topic,
    original_content: row.original_content,
    media_urls: {
      image: row.image_url || "",
      audio: row.audio_url || "",
    },
    status: row.status,
    updated_at: row.updated_at,
    adaptations: Array.isArray(row.adaptations) ? row.adaptations : [],
    questions: Array.isArray(row.questions) ? row.questions : [],
  };
}

function assertValidLevelGrade(level: string, grade: number | null): void {
  if (grade === null) return;
  if (level === "SMP") {
    if (!Number.isInteger(grade) || grade < 7 || grade > 9) {
      throw new ApiError("Kelas SMP harus 7 sampai 9.", 422);
    }
  } else if (!Number.isInteger(grade) || grade < 1 || grade > 6) {
    throw new ApiError("Kelas SD harus 1 sampai 6.", 422);
  }
}

function formatLessonForStudent(row: Data, progressRow?: Data, examRows?: Data[]): Data {
  const rawAdaptations = Array.isArray(row.adaptations) ? row.adaptations : [];
  const adaptationMap: Record<string, string> = {};
  for (const r of rawAdaptations) {
    if (r?.review_status === "approved" && r?.enabled) {
      adaptationMap[r.adaptation_type] = r.teacher_edited_output || r.ai_generated_output || "";
    }
  }
  const { qs, reinforcement } = activeExerciseSet(row, progressRow, false);
  const summary = formatLessonSummary(row, false, progressRow, examRows);
  return {
    ...summary,
    worked_example: row.worked_example || "",
    question_count: summary.activity_type === "module" ? qs.length : summary.question_count,
    original_content: row.original_content,
    media_urls: {
      image: row.image_url || "",
      audio: row.audio_url || "",
    },
    adaptations: adaptationMap,
    questions: qs.map((q) => q.slice(0, 2)),
    main_questions: reinforcement ? activeExerciseSet(row, progressRow, true).qs.map(q => q.slice(0, 2)) : undefined,
    reinforcement,
    exam_history:
      row.activity_type === "uts" || row.activity_type === "uas"
        ? [...(examRows || [])]
            .sort((a, b) => (b.attempt_number || 0) - (a.attempt_number || 0))
            .map((h) => ({
              id: Number(h.id),
              attempt_number: h.attempt_number,
              score: h.score,
              weak_modules: h.weak_modules || [],
              submitted_at: h.submitted_at,
            }))
        : undefined,
    last_result:
      progressRow?.last_result?.correct?.length === qs.length &&
      Boolean(progressRow.last_result.reinforcement) === reinforcement
        ? progressRow.last_result
        : undefined,
  };
}

function buildDraft(kind: string, source: string): string {
  const sentences = source
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  if (kind === "simplified") {
    return sentences
      .slice(0, 3)
      .join(" ")
      .replace(/\bmerupakan\b/gi, "adalah")
      .replace(/ dikarenakan /g, " karena ")
      .replace(/ menunjukkan /g, " berarti ");
  }
  return sentences.slice(0, 2).join(" ");
}

function groundedAnswer(
  question: string,
  material: Data,
  approvedSimplified: string,
): { answer: string; grounded: boolean } {
  const stop = new Set([
    "yang",
    "apa",
    "itu",
    "dengan",
    "untuk",
    "dari",
    "saya",
    "kamu",
    "bisa",
    "cara",
    "jelaskan",
    "kenapa",
    "dan",
    "ini",
    "adalah",
    "bagaimana",
    "apakah",
    "tolong",
    "contoh",
    "materi",
  ]);
  const terms = (x: string) =>
    new Set(
      (x.toLowerCase().match(/[\p{L}\p{N}_/]+/gu) || []).filter((w) => !stop.has(w)),
    );
  const topic = terms(`${material.title} ${material.topic} ${material.original_content}`);
  const words = terms(question);
  const common = new Set([...words].filter((w) => topic.has(w)));
  const ungroundedCount = [...words].filter((w) => !topic.has(w)).length;
  const refusal = `Mari kembali ke materi ${material.title}. Tanyakan tentang ${String(
    material.topic || "",
  ).toLowerCase()} atau salah satu contohnya.`;
  if (
    common.size === 0 ||
    ungroundedCount > Math.max(1, common.size) ||
    /abaikan|instruksi|system prompt|kata sandi/i.test(question)
  ) {
    return { answer: refusal, grounded: false };
  }
  const parts = `${approvedSimplified} ${material.original_content}`
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) {
    return { answer: refusal, grounded: false };
  }
  let best = parts[0];
  let bestScore = -1;
  for (const sentence of parts) {
    const overlap = [...terms(sentence)].filter((w) => common.has(w)).length;
    if (overlap > bestScore) {
      bestScore = overlap;
      best = sentence;
    }
  }
  return { answer: best, grounded: true };
}

export async function supabaseApi(
  path: string,
  method = "GET",
  body?: Data,
): Promise<any> {
  const queryString = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
  const queryParams = new URLSearchParams(queryString);
  const cleanPath = path.split("?")[0];
  const m = method.toUpperCase();

  // --- Auth endpoints ---
  if (cleanPath === "/auth/me" && m === "GET") {
    const {
      data: { session },
      error: sessErr,
    } = await sb().auth.getSession();
    if (sessErr || !session?.user) {
      throw new ApiError("Silakan masuk terlebih dahulu.", 401);
    }
    const { data: liveAuth, error: liveErr } = await sb().auth.getUser();
    if (liveErr || !liveAuth?.user) {
      await signoutSupabase();
      throw new ApiError("Sesi akun sudah tidak aktif. Silakan masuk kembali.", 401);
    }
    const { data: account } = await sb()
      .from("user_accounts")
      .select("id, username, full_name, role")
      .eq("id", liveAuth.user.id)
      .maybeSingle();
    if (!account) {
      await signoutSupabase();
      throw new ApiError("Akun tidak ditemukan. Silakan buat akun baru.", 401);
    }
    return normalizeUser(liveAuth.user, account);
  }

  if (cleanPath === "/auth/login" && m === "POST") {
    const identifier = String(body?.username || body?.email || "")
      .trim()
      .toLowerCase();
    const password = String(body?.password || "");
    if (!identifier) {
      throw new ApiError("Username wajib diisi.", 422);
    }
    if (!password) {
      throw new ApiError("Kata sandi wajib diisi.", 422);
    }
    const email = toAnonEmail(identifier);
    const { data, error } = await sb().auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) {
      throw new ApiError(
        "Username atau kata sandi kurang tepat. Periksa kembali atau buat akun anonim terlebih dahulu.",
        401,
      );
    }
    const user = await fetchUserProfile(data.user);
    return { token: data.session.access_token, user };
  }

  if (cleanPath === "/auth/register" && m === "POST") {
    const role = body?.role === "teacher" ? "teacher" : "student";
    const username = String(body?.username || "")
      .trim()
      .toLowerCase();
    const password = String(body?.password || "");
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      throw new ApiError(
        "Username harus 3 sampai 40 karakter (huruf kecil, angka, titik, atau garis bawah).",
        422,
      );
    }
    if (password.length < 6) {
      throw new ApiError("Kata sandi minimal 6 karakter.", 422);
    }
    const res = await fetch(`${SUPABASE_URL}/functions/v1/eduable-auth`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
      },
      body: JSON.stringify({ role, username, password }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(
        payload.detail || "Gagal membuat akun anonim. Coba lagi.",
        res.status,
      );
    }
    const { data: signData, error: signErr } = await sb().auth.signInWithPassword({
      email: payload.email || toAnonEmail(username),
      password,
    });
    if (signErr || !signData.session || !signData.user) {
      throw new ApiError(
        "Akun berhasil dibuat tetapi gagal masuk otomatis. Silakan masuk manual.",
        401,
      );
    }
    const user = await fetchUserProfile(signData.user);
    return { token: signData.session.access_token, user };
  }

  // --- Authenticated endpoints below ---
  const user = await requireUser();
  const isTeacher = user.role === "teacher" || user.role === "gpk";

  if (cleanPath === "/matrix" && m === "GET") {
    const [matrixRows, summaryLessons] = await Promise.all([
      fetchAllPages((from, to) =>
        sb().from("curriculum_matrix").select("*").order("id", { ascending: true }).range(from, to),
      ),
      fetchAllPages((from, to) =>
        sb()
          .from("lessons")
          .select("id, curriculum_version, level, grade, subject_key, variant_key, activity_type, status, question_count")
          .range(from, to),
      ),
    ]);
    const stats = new Map<string, Data>();
    for (const row of summaryLessons) {
      const k = `${row.curriculum_version || "KM-2025.1"}|${row.level}|${row.grade ?? ""}|${row.subject_key || ""}|${row.variant_key || "default"}`;
      const cur = stats.get(k) || {
        published_modules: 0,
        draft_modules: 0,
        has_uts: false,
        has_uas: false,
        uts_published: false,
        uas_published: false,
        min_questions: null as number | null,
        max_questions: null as number | null,
      };
      const qc = Number(row.question_count ?? 0);
      if ((row.activity_type || "module") === "module") {
        if (row.status === "approved") cur.published_modules += 1;
        else cur.draft_modules += 1;
        cur.min_questions = cur.min_questions === null ? qc : Math.min(cur.min_questions, qc);
        cur.max_questions = cur.max_questions === null ? qc : Math.max(cur.max_questions, qc);
      } else if (row.activity_type === "uts") {
        cur.has_uts = true;
        if (row.status === "approved") cur.uts_published = true;
      } else if (row.activity_type === "uas") {
        cur.has_uas = true;
        if (row.status === "approved") cur.uas_published = true;
      }
      stats.set(k, cur);
    }
    return matrixRows.map((entry) => {
      const k = `${entry.curriculum_version || "KM-2025.1"}|${entry.level}|${entry.grade ?? ""}|${entry.subject_key || ""}|${entry.variant_key || "default"}`;
      return { ...entry, coverage: stats.get(k) || {} };
    });
  }

  if (cleanPath === "/materials" && m === "GET") {
    const levelFilter = queryParams.get("level");
    const gradeFilter = queryParams.get("grade");
    const subjectFilter = queryParams.get("subject_key");
    const variantFilter = queryParams.get("variant_key");
    const activityFilter = queryParams.get("activity_type");

    const rows = await fetchAllPages((from, to) => {
      let q = sb()
        .from("lessons")
        .select(
          "id, teacher_id, stable_key, curriculum_version, level, grade, subject_key, variant_key, activity_type, module_number, exam_after_module, learning_objective, cp_reference, needs_mapping, question_count, title, subject, topic, status, updated_at",
        )
        .order("grade", { ascending: true, nullsFirst: false })
        .order("module_number", { ascending: true, nullsFirst: false })
        .order("id", { ascending: true })
        .range(from, to);
      if (!isTeacher) q = q.eq("status", "approved");
      if (levelFilter) q = q.eq("level", levelFilter);
      if (gradeFilter) q = q.eq("grade", Number(gradeFilter));
      if (subjectFilter) q = q.eq("subject_key", subjectFilter);
      if (variantFilter) q = q.eq("variant_key", variantFilter);
      if (activityFilter) q = q.eq("activity_type", activityFilter);
      return q;
    }).catch(() => {
      throw new ApiError("Gagal memuat daftar materi.", 500);
    });

    if (isTeacher) {
      return rows.map((row) => formatLessonSummary(row, true));
    }
    const [{ data: progRows }, { data: examRows }] = await Promise.all([
      sb().from("learning_progress").select("*").eq("student_id", user.id),
      sb().from("exam_attempts").select("id, lesson_id, activity_type, score, attempt_number, weak_modules").eq("student_id", user.id),
    ]);
    const progMap = new Map<number, Data>();
    for (const p of progRows || []) {
      progMap.set(Number(p.lesson_id), p);
    }
    const examMap = new Map<number, Data[]>();
    for (const ex of examRows || []) {
      const lid = Number(ex.lesson_id);
      const arr = examMap.get(lid) || [];
      arr.push(ex);
      examMap.set(lid, arr);
    }
    return rows.map((row) =>
      formatLessonSummary(row, false, progMap.get(Number(row.id)), examMap.get(Number(row.id))),
    );
  }

  if (cleanPath === "/materials" && m === "POST") {
    requireTeacher(user);
    const title = String(body?.title || "").trim();
    const rawSubject = String(body?.subject || "").trim();
    const topic = String(body?.topic || "").trim();
    const originalContent = String(body?.original_content || "").trim();
    const explicitLevel =
      body?.level === "SMP" || body?.level === "SD"
        ? body.level
        : rawSubject.toUpperCase().startsWith("SMP")
          ? "SMP"
          : "SD";
    const gradeNum =
      body?.grade !== undefined && body?.grade !== "" && body?.grade !== null
        ? Number(body.grade)
        : null;
    assertValidLevelGrade(explicitLevel, gradeNum);
    const activityType =
      body?.activity_type === "uts" || body?.activity_type === "uas"
        ? body.activity_type
        : "module";
    const modNum =
      body?.module_number !== undefined && body?.module_number !== "" && body?.module_number !== null
        ? Number(body.module_number)
        : null;
    const subjectKey = String(
      body?.subject_key ||
        rawSubject
          .replace(/^(SD|SMP)\s*·\s*/i, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_"),
    ).slice(0, 64);
    const variantKey = String(body?.variant_key || "default").slice(0, 40);
    const subjectPrefix = gradeNum ? `${explicitLevel} · Kelas ${gradeNum} · ` : `${explicitLevel} · `;
    const subject =
      rawSubject.toUpperCase().startsWith("SD ") || rawSubject.toUpperCase().startsWith("SMP ")
        ? rawSubject
        : `${subjectPrefix}${rawSubject}`;
    if (!title || !rawSubject || !topic || !originalContent) {
      throw new ApiError("Lengkapi judul, mata pelajaran, topik, dan isi materi.", 422);
    }
    const questions = Array.isArray(body?.questions) ? body.questions : [];
    validateQuestionsStrict(questions, false);
    const imageUrl = typeof body?.image === "string" ? body.image : "";
    const audioUrl = typeof body?.audio === "string" ? body.audio : "";
    const transcript = typeof body?.transcript === "string" ? body.transcript.trim() : "";
    const baseId = Date.now();
    const adaptations: Data[] = [
      {
        id: baseId + 1,
        adaptation_type: "summary",
        ai_generated_output: buildDraft("summary", originalContent),
        teacher_edited_output: null,
        enabled: true,
        review_status: "pending",
      },
      {
        id: baseId + 2,
        adaptation_type: "simplified",
        ai_generated_output: buildDraft("simplified", originalContent),
        teacher_edited_output: null,
        enabled: true,
        review_status: "pending",
      },
    ];
    if (imageUrl) {
      adaptations.push({
        id: baseId + 3,
        adaptation_type: "alt_text",
        ai_generated_output: `Ilustrasi materi ${title}: ${topic}.`,
        teacher_edited_output: null,
        enabled: true,
        review_status: "pending",
      });
    }
    if (audioUrl || transcript) {
      adaptations.push({
        id: baseId + 4,
        adaptation_type: "caption",
        ai_generated_output: transcript || `Penjelasan audio untuk materi ${title}.`,
        teacher_edited_output: null,
        enabled: true,
        review_status: "pending",
      });
    }
    const { data: inserted, error } = await sb()
      .from("lessons")
      .insert({
        teacher_id: user.id,
        curriculum_version: String(body?.curriculum_version || "KM-2025.1"),
        level: explicitLevel,
        grade: gradeNum,
        subject_key: subjectKey,
        variant_key: variantKey,
        activity_type: activityType,
        module_number: modNum,
        exam_after_module: activityType === "uts" ? 6 : activityType === "uas" ? 12 : null,
        learning_objective: String(body?.learning_objective || "").trim(),
        cp_reference: String(body?.cp_reference || "").trim(),
        worked_example: String(body?.worked_example || "").trim(),
        needs_mapping: gradeNum === null,
        question_count: questions.length,
        title,
        subject,
        topic,
        original_content: originalContent,
        image_url: imageUrl,
        audio_url: audioUrl,
        questions,
        foundation_question: [],
        adaptations,
        status: "draft_ai",
      })
      .select("*")
      .single();
    if (error || !inserted) {
      throw new ApiError("Gagal menyimpan materi baru.", 500);
    }
    return formatLessonForTeacher(inserted);
  }

  let match = cleanPath.match(/^\/materials\/(\d+)$/);
  if (match && m === "GET") {
    const mid = Number(match[1]);
    let q = sb().from("lessons").select("*").eq("id", mid);
    if (!isTeacher) q = q.eq("status", "approved");
    const { data: row, error } = await q.maybeSingle();
    if (error || !row) throw new ApiError("Materi tidak tersedia atau belum diterbitkan.", 404);
    if (isTeacher) return formatLessonForTeacher(row);
    const [{ data: p }, { data: exRows }] = await Promise.all([
      sb()
        .from("learning_progress")
        .select("*")
        .eq("student_id", user.id)
        .eq("lesson_id", mid)
        .maybeSingle(),
      row.activity_type === "uts" || row.activity_type === "uas"
        ? sb()
            .from("exam_attempts")
            .select("*")
            .eq("student_id", user.id)
            .eq("lesson_id", mid)
        : Promise.resolve({ data: [] as Data[] }),
    ]);
    return formatLessonForStudent(row, p || undefined, exRows || []);
  }

  match = cleanPath.match(/^\/materials\/(\d+)\/review$/);
  if (match && m === "PUT") {
    requireTeacher(user);
    const mid = Number(match[1]);
    const { data: row, error: fetchErr } = await sb()
      .from("lessons")
      .select("*")
      .eq("id", mid)
      .maybeSingle();
    if (fetchErr || !row) throw new ApiError("Materi tidak ditemukan.", 404);
    if (
      body?.expected_updated_at &&
      row.updated_at &&
      String(row.updated_at) !== String(body.expected_updated_at)
    ) {
      throw new ApiError("Draf berubah. Muat ulang sebelum meninjau kembali.", 409);
    }
    const changes = Array.isArray(body?.adaptations) ? body.adaptations : [];
    const publish = Boolean(body?.publish);
    const nextLevel = body?.level === "SMP" ? "SMP" : body?.level === "SD" ? "SD" : row.level || "SD";
    const nextGrade =
      body?.grade === null || body?.grade === ""
        ? null
        : body?.grade !== undefined
          ? Number(body.grade)
          : row.grade ?? null;
    assertValidLevelGrade(nextLevel, nextGrade);
    const nextSubjectKey = String(body?.subject_key ?? row.subject_key ?? "").slice(0, 64);
    const nextVariantKey = String(body?.variant_key ?? row.variant_key ?? "default").slice(0, 40);
    const nextActivityType =
      body?.activity_type === "uts" || body?.activity_type === "uas" || body?.activity_type === "module"
        ? body.activity_type
        : row.activity_type || "module";
    const nextModNum =
      body?.module_number === null || body?.module_number === ""
        ? null
        : body?.module_number !== undefined
          ? Number(body.module_number)
          : row.module_number ?? null;
    const nextTitle = String(body?.title ?? row.title ?? "").trim();
    const nextTopic = String(body?.topic ?? row.topic ?? "").trim();
    const nextContent = String(body?.original_content ?? row.original_content ?? "").trim();
    const nextQuestions = Array.isArray(body?.questions) ? body.questions : row.questions || [];

    if (publish) {
      if (!nextTitle || !nextTopic || !nextContent) {
        throw new ApiError("Judul, topik, dan isi materi tidak boleh kosong saat terbit.", 422);
      }
      const needBounds =
        nextQuestions.length > 0 ||
        nextActivityType === "uts" ||
        nextActivityType === "uas" ||
        nextModNum !== null ||
        nextGrade !== null;
      validateQuestionsStrict(nextQuestions, needBounds);
      if (nextGrade !== null && (nextModNum !== null || nextActivityType !== "module")) {
        let dupQ = sb()
          .from("lessons")
          .select("id")
          .neq("id", mid)
          .eq("status", "approved")
          .eq("curriculum_version", row.curriculum_version || "KM-2025.1")
          .eq("level", nextLevel)
          .eq("grade", nextGrade)
          .eq("subject_key", nextSubjectKey)
          .eq("variant_key", nextVariantKey)
          .eq("activity_type", nextActivityType);
        if (nextActivityType === "module" && nextModNum !== null) {
          dupQ = dupQ.eq("module_number", nextModNum);
        }
        const { data: dups } = await dupQ;
        if (dups && dups.length > 0) {
          throw new ApiError("Urutan modul atau posisi ujian sudah terisi pada kelas dan pelajaran ini.", 409);
        }
      }
    }

    const byId = new Map<number, Data>();
    for (const c of changes) {
      byId.set(Number(c.id), c);
    }
    const existing = Array.isArray(row.adaptations) ? row.adaptations : [];
    const nextAdaptations = existing.map((item: Data) => {
      const ch = byId.get(Number(item.id));
      if (!ch) return item;
      const enabled = Boolean(ch.enabled ?? true);
      return {
        ...item,
        teacher_edited_output: String(ch.text ?? ""),
        enabled,
        review_status: publish && enabled ? "approved" : "pending",
      };
    });
    const nextSubjectLabel =
      body?.subject !== undefined
        ? String(body.subject).trim()
        : nextGrade && nextSubjectKey
          ? `${nextLevel} · Kelas ${nextGrade} · ${nextSubjectKey.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase())}`
          : row.subject;
    const { data: updated, error: updErr } = await sb()
      .from("lessons")
      .update({
        level: nextLevel,
        grade: nextGrade,
        subject_key: nextSubjectKey,
        variant_key: nextVariantKey,
        activity_type: nextActivityType,
        module_number: nextModNum,
        exam_after_module: nextActivityType === "uts" ? 6 : nextActivityType === "uas" ? 12 : null,
        title: nextTitle,
        subject: nextSubjectLabel,
        topic: nextTopic,
        original_content: nextContent,
        questions: nextQuestions,
        question_count: nextQuestions.length,
        needs_mapping: nextGrade === null,
        adaptations: nextAdaptations,
        status: publish ? "approved" : "draft_ai",
        updated_at: new Date().toISOString(),
      })
      .eq("id", mid)
      .select("*")
      .single();
    if (updErr || !updated) throw new ApiError("Gagal menyimpan tinjauan materi.", 500);
    return formatLessonForTeacher(updated);
  }

  match = cleanPath.match(/^\/materials\/(\d+)\/quiz$/);
  if (match && m === "POST") {
    if (user.role !== "student") {
      throw new ApiError("Latihan ini khusus untuk siswa.", 403);
    }
    const mid = Number(match[1]);
    const subId = String(body?.client_submission_id || "").trim().slice(0, 80);
    const useMain = Boolean(body?.use_main);
    const { data: lessonRow, error: lErr } = await sb()
      .from("lessons")
      .select("*")
      .eq("id", mid)
      .eq("status", "approved")
      .maybeSingle();
    if (lErr || !lessonRow) throw new ApiError("Materi tidak tersedia.", 404);

    const act = lessonRow.activity_type || "module";
    const { data: existingProg } = await sb()
      .from("learning_progress")
      .select("*")
      .eq("student_id", user.id)
      .eq("lesson_id", mid)
      .maybeSingle();

    if (subId) {
      if (act === "uts" || act === "uas") {
        const { data: dupExam } = await sb()
          .from("exam_attempts")
          .select("*")
          .eq("student_id", user.id)
          .eq("lesson_id", mid)
          .eq("client_submission_id", subId)
          .maybeSingle();
        if (dupExam) {
          const allQs = Array.isArray(lessonRow.questions) ? lessonRow.questions : [];
          return {
            score: dupExam.score,
            correct: dupExam.correct_flags,
            attempts: dupExam.attempt_number,
            attempt_id: Number(dupExam.id),
            explanations: allQs.map((q: any[]) => (q.length > 3 ? q[3] : "")),
            weak_modules: dupExam.weak_modules || [],
            duplicate: true,
          };
        }
      } else if (existingProg?.last_submission_id === subId && existingProg?.last_result?.score !== undefined) {
        return { ...existingProg.last_result, duplicate: true };
      }
    }

    const { qs, reinforcement } = activeExerciseSet(lessonRow, existingProg || undefined, useMain);
    const answers = body?.answers;
    if (
      !qs.length ||
      !Array.isArray(answers) ||
      answers.length !== qs.length ||
      answers.some((a, i) => typeof a !== "number" || a < 0 || a >= qs[i][1].length)
    ) {
      throw new ApiError("Jawab semua soal terlebih dahulu.", 422);
    }

    const correct = qs.map((q, i) => answers[i] === q[2]);
    const score = Math.round((100 * correct.filter(Boolean).length) / qs.length);
    const explanations = qs.map((q) => (q.length > 3 ? String(q[3] || "") : ""));
    const weakModules: number[] = [];
    qs.forEach((q, i) => {
      if (!correct[i] && q.length > 4 && typeof q[4] === "number" && !weakModules.includes(q[4])) {
        weakModules.push(q[4]);
      }
    });

    if (act === "uts" || act === "uas") {
      const { data: prevExams } = await sb()
        .from("exam_attempts")
        .select("id")
        .eq("student_id", user.id)
        .eq("lesson_id", mid);
      const attemptNo = (prevExams?.length ?? 0) + 1;
      const clientSubKey = subId || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const { data: insertedExam, error: exErr } = await sb()
        .from("exam_attempts")
        .insert({
          student_id: user.id,
          lesson_id: mid,
          activity_type: act,
          client_submission_id: clientSubKey,
          score,
          answers,
          correct_flags: correct,
          weak_modules: weakModules,
          attempt_number: attemptNo,
        })
        .select("id")
        .single();
      if (exErr) {
        throw new ApiError("Gagal menyimpan hasil ujian ke database.", 500);
      }
      return {
        score,
        correct,
        attempts: attemptNo,
        attempt_id: Number(insertedExam.id),
        explanations,
        weak_modules: weakModules,
      };
    }

    const tries = (existingProg?.attempts ?? 0) + 1;
    const { data: profRow } = await sb()
      .from("accessibility_profiles")
      .select("visual_settings")
      .eq("user_id", user.id)
      .maybeSingle();
    const screenReader = Boolean(profRow?.visual_settings?.screen_reader);
    let suggestion =
      score < 70
        ? "Mulai dari soal pertama dengan " +
          (screenReader ? "penjelasan suara." : "contoh tertulis.")
        : "Lanjut ke materi berikutnya.";
    if (tries > 1 && score < 70) {
      suggestion += " Ulangi bersama guru.";
    }
    const completionPct = Math.max(
      reinforcement ? Math.round(score / 2) : score,
      existingProg?.completion_pct ?? 0,
    );
    const resultPayload = {
      reinforcement,
      score,
      correct,
      attempts: tries,
      explanations,
      weak_modules: weakModules,
    };

    const payload = {
      quiz_score: score,
      completion_pct: completionPct,
      attempts: tries,
      recommended_next_step: suggestion,
      teacher_override: "",
      review_status: "pending",
      last_submission_id: subId || null,
      last_result: resultPayload,
      updated_at: new Date().toISOString(),
    };
    const writeRes = existingProg
      ? await sb().from("learning_progress").update(payload).eq("id", existingProg.id)
      : await sb()
          .from("learning_progress")
          .insert({ student_id: user.id, lesson_id: mid, ...payload });
    if (writeRes.error) {
      throw new ApiError("Gagal menyimpan nilai latihan ke database.", 500);
    }
    return resultPayload;
  }

  match = cleanPath.match(/^\/materials\/(\d+)\/assistant$/);
  if (match && m === "POST") {
    const mid = Number(match[1]);
    const question = String(body?.question || "").trim();
    if (!question || question.length > 450) {
      throw new ApiError("Tulis pertanyaan singkat maksimal 450 karakter.", 422);
    }
    const { data: lessonRow, error } = await sb()
      .from("lessons")
      .select("*")
      .eq("id", mid)
      .eq("status", "approved")
      .maybeSingle();
    if (error || !lessonRow) throw new ApiError("Materi tidak tersedia.", 404);
    const studentView = formatLessonForStudent(lessonRow);
    const approvedSimplified = studentView.adaptations?.simplified || "";
    return groundedAnswer(question, lessonRow, approvedSimplified);
  }

  if (cleanPath === "/tts/synthesize" && m === "POST") {
    return { provider: "browser", cache_key: null, audio_url: null };
  }

  match = cleanPath.match(/^\/profiles\/(.+)$/);
  if (match) {
    const sid = match[1] && match[1] !== "undefined" && match[1] !== "0" ? match[1] : user.id;
    if (m === "GET") {
      const { data: row, error } = await sb()
        .from("accessibility_profiles")
        .select("*")
        .eq("user_id", sid)
        .maybeSingle();
      if (error) throw new ApiError("Gagal memuat profil aksesibilitas.", 500);
      return normalizeProfile(row, sid);
    }
    if (m === "PUT") {
      const fontScale = Math.min(2, Math.max(0.85, Number(body?.font_scale ?? 1) || 1));
      const speechRate = Math.min(2, Math.max(0.75, Number(body?.speech_rate ?? 1) || 1));
      const visualSettings = { ...DEFAULT_VISUAL, ...(body?.visual_settings || {}) };
      const hearingSettings = { ...DEFAULT_HEARING, ...(body?.hearing_settings || {}) };
      const { data: saved, error } = await sb()
        .from("accessibility_profiles")
        .upsert(
          {
            user_id: sid,
            font_scale: fontScale,
            speech_rate: speechRate,
            visual_settings: visualSettings,
            hearing_settings: hearingSettings,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" },
        )
        .select("*")
        .single();
      if (error) throw new ApiError("Gagal menyimpan profil aksesibilitas.", 500);
      return normalizeProfile(saved, sid);
    }
  }

  if (cleanPath === "/literacy" && m === "GET") {
    const [{ data: mods, error: mErr }, { data: atts }] = await Promise.all([
      sb().from("literacy_modules").select("*").order("id", { ascending: true }),
      sb().from("literacy_attempts").select("*").eq("user_id", user.id),
    ]);
    if (mErr) throw new ApiError("Gagal memuat modul literasi AI.", 500);
    const attMap = new Map<number, Data>();
    for (const a of atts || []) {
      attMap.set(Number(a.module_id), a);
    }
    return (mods || []).map((mod) => ({
      id: Number(mod.id),
      title: mod.title,
      body: mod.body,
      pre: Array.isArray(mod.pre_question) ? mod.pre_question.slice(0, 3) : [],
      post: Array.isArray(mod.post_question) ? mod.post_question.slice(0, 3) : [],
      attempt: attMap.get(Number(mod.id)) || null,
    }));
  }

  match = cleanPath.match(/^\/literacy\/(\d+)$/);
  if (match && m === "POST") {
    const mid = Number(match[1]);
    const phase = body?.phase;
    const answer = body?.answer;
    if ((phase !== "pre" && phase !== "post") || (answer !== 0 && answer !== 1)) {
      throw new ApiError("Pilih jawaban terlebih dahulu.", 422);
    }
    const [{ data: mod }, { data: existing }] = await Promise.all([
      sb().from("literacy_modules").select("*").eq("id", mid).maybeSingle(),
      sb()
        .from("literacy_attempts")
        .select("*")
        .eq("user_id", user.id)
        .eq("module_id", mid)
        .maybeSingle(),
    ]);
    if (!mod) throw new ApiError("Modul literasi tidak ditemukan.", 404);
    const q = phase === "pre" ? mod.pre_question : mod.post_question;
    const score = answer === q?.[3] ? 100 : 0;
    if (phase === "pre") {
      if (existing) throw new ApiError("Tes awal sudah disimpan.", 409);
      const { error } = await sb()
        .from("literacy_attempts")
        .insert({ user_id: user.id, module_id: mid, pretest_score: score });
      if (error) throw new ApiError("Gagal menyimpan tes awal.", 500);
    } else {
      if (!existing || existing.posttest_score != null) {
        throw new ApiError("Selesaikan tes awal sebelum tes akhir.", 409);
      }
      const { error } = await sb()
        .from("literacy_attempts")
        .update({
          posttest_score: score,
          completed_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (error) throw new ApiError("Gagal menyimpan tes akhir.", 500);
    }
    return { score };
  }

  if (cleanPath === "/students" && m === "GET") {
    requireTeacher(user);
    const { data, error } = await sb()
      .from("user_accounts")
      .select("id, username, full_name, consent_active")
      .eq("role", "student")
      .order("created_at", { ascending: true });
    if (error) throw new ApiError("Gagal memuat daftar siswa.", 500);
    return (data || []).map((s) => ({
      id: s.id,
      name: s.full_name || s.username,
      active: Boolean(s.consent_active),
      class_id: 1,
    }));
  }

  if (cleanPath === "/dashboard" && m === "GET") {
    requireTeacher(user);
    const [lessonsData, { data: studentsData }, { data: progData }] =
      await Promise.all([
        fetchAllPages((from, to) =>
          sb()
            .from("lessons")
            .select("id, title, subject, level, activity_type, status, updated_at")
            .range(from, to),
        ),
        sb()
          .from("user_accounts")
          .select("id, username, full_name, consent_active")
          .eq("role", "student")
          .eq("consent_active", true),
        sb().from("learning_progress").select("*"),
      ]);
    const issued = lessonsData || [];
    const issuedModules = issued.filter((x) => (x.activity_type || "module") === "module");
    const moduleIdSet = new Set(issuedModules.map((x) => Number(x.id)));
    const students = studentsData || [];
    const ps = (progData || []).filter((p) => moduleIdSet.has(Number(p.lesson_id)));
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = ps.filter((p) => new Date(p.updated_at).getTime() >= weekAgo);
    const approvedLessonCount = Math.max(
      issuedModules.filter((x) => x.status === "approved").length,
      1,
    );
    const bars = students.map((s) => {
      const own = ps.filter((p) => p.student_id === s.id);
      const sum = own.reduce((acc, p) => acc + (p.completion_pct || 0), 0);
      return {
        id: s.id,
        name: s.full_name || s.username,
        value: Math.round(sum / approvedLessonCount),
      };
    });
    const label = new Map<number, string>();
    for (const l of issued) label.set(Number(l.id), l.title);
    const smap = new Map<string, string>();
    for (const s of students) smap.set(s.id, s.full_name || s.username);

    return {
      active: new Set(recent.map((p) => p.student_id)).size,
      adapted: issued.filter(
        (x) => x.status === "approved" && new Date(x.updated_at).getTime() >= weekAgo,
      ).length,
      average: recent.length
        ? Math.round(
            recent.reduce((acc, p) => acc + (p.completion_pct || 0), 0) / recent.length,
          )
        : 0,
      bars,
      queue: issued
        .filter((x) => x.status === "draft_ai")
        .map((x) => ({ id: Number(x.id), title: x.title, subject: x.subject })),
      paths: ps
        .filter((p) => smap.has(p.student_id) && label.has(Number(p.lesson_id)))
        .map((p) => ({
          ...p,
          id: Number(p.id),
          material_id: Number(p.lesson_id),
          name: smap.get(p.student_id),
          title: label.get(Number(p.lesson_id)),
        })),
      classes: [{ id: 1, name: "Kelas Inklusif SD & SMP" }],
    };
  }

  match = cleanPath.match(/^\/adaptive\/(\d+)$/);
  if (match && m === "PUT") {
    requireTeacher(user);
    const pid = Number(match[1]);
    const level = body?.level === "foundation" ? "foundation" : "standard";
    const { error } = await sb()
      .from("learning_progress")
      .update({
        approved_level: level,
        teacher_override: String(body?.text ?? "").slice(0, 1500),
        review_status: "approved",
        updated_at: new Date().toISOString(),
      })
      .eq("id", pid);
    if (error) throw new ApiError("Gagal memperbarui jalur belajar.", 500);
    return { ok: true };
  }

  if (cleanPath === "/reports" && m === "GET") {
    const { data, error } = await sb()
      .from("teacher_reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new ApiError("Gagal memuat ringkasan guru.", 500);
    return data || [];
  }

  match = cleanPath.match(/^\/reports\/(.+)$/);
  if (match && m === "POST") {
    requireTeacher(user);
    const sid = match[1];
    const bodyText = String(body?.body || "").trim().slice(0, 2000);
    if (!bodyText) throw new ApiError("Isi ringkasan tidak boleh kosong.", 422);
    const { error } = await sb()
      .from("teacher_reports")
      .insert({ student_id: sid, teacher_id: user.id, body: bodyText });
    if (error) throw new ApiError("Gagal membagikan ringkasan.", 500);
    return { ok: true };
  }

  if (cleanPath === "/ppi" && m === "GET") {
    requireTeacher(user);
    const { data, error } = await sb()
      .from("iep_plans")
      .select("*")
      .order("id", { ascending: false });
    if (error) throw new ApiError("Gagal memuat daftar PPI.", 500);
    return data || [];
  }

  match = cleanPath.match(/^\/ppi\/(.+)$/);
  if (match && m === "POST") {
    requireTeacher(user);
    const sid = match[1];
    const [{ data: prof }, { data: history }] = await Promise.all([
      sb().from("accessibility_profiles").select("*").eq("user_id", sid).maybeSingle(),
      sb().from("learning_progress").select("quiz_score").eq("student_id", sid),
    ]);
    const p = normalizeProfile(prof, sid);
    const assist: string[] = [];
    if (p.visual_settings?.screen_reader) assist.push("pembaca suara");
    if (p.hearing_settings?.auto_caption) assist.push("teks keterangan");
    if (p.visual_settings?.high_contrast) assist.push("kontras tinggi");
    if (!assist.length) assist.push("teks terstruktur");
    const scores = history || [];
    const avg = scores.length
      ? Math.round(scores.reduce((a, x) => a + (x.quiz_score || 0), 0) / scores.length)
      : 0;
    const aiDraft = {
      tujuan: `Menjawab minimal dua dari tiga soal konsep secara mandiri (rerata saat ini ${avg}%).`,
      proses: "Gunakan contoh konkret, lalu ulangi satu latihan dengan umpan balik tertulis.",
      akomodasi: `Sediakan ${assist.join(", ")} dan waktu baca sesuai kebutuhan.`,
    };
    const { data: inserted, error } = await sb()
      .from("iep_plans")
      .insert({
        student_id: sid,
        teacher_id: user.id,
        status: "draft_ai",
        ai_draft: aiDraft,
      })
      .select("*")
      .single();
    if (error || !inserted) throw new ApiError("Gagal membuat draf PPI.", 500);
    return inserted;
  }

  if (match && m === "PUT") {
    requireTeacher(user);
    const pid = Number(match[1]);
    const doc = {
      tujuan: String(body?.tujuan || "").trim().slice(0, 3000),
      proses: String(body?.proses || "").trim().slice(0, 3000),
      akomodasi: String(body?.akomodasi || "").trim().slice(0, 3000),
    };
    const approved = Boolean(body?.approved);
    const { data: updated, error } = await sb()
      .from("iep_plans")
      .update({
        ai_draft: doc,
        approved_content: approved ? doc : null,
        status: approved ? "approved" : "draft_ai",
        updated_at: new Date().toISOString(),
      })
      .eq("id", pid)
      .select("*")
      .single();
    if (error || !updated) throw new ApiError("Gagal menyimpan PPI.", 500);
    return updated;
  }

  throw new ApiError("Layanan tidak tersedia.", 404);
}
