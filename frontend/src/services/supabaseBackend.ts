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

function formatLessonForTeacher(row: Data): Data {
  return {
    id: Number(row.id),
    level: row.level,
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

function activeExerciseSet(row: Data, progressRow?: Data): { qs: any[][]; reinforcement: boolean } {
  const rawQuestions = Array.isArray(row.questions) ? row.questions : [];
  const foundationQ = Array.isArray(row.foundation_question) ? row.foundation_question : [];
  if (progressRow?.approved_level === "foundation") {
    const qs = foundationQ.length >= 2 ? [foundationQ] : rawQuestions.slice(0, 1);
    return { qs, reinforcement: true };
  }
  return { qs: rawQuestions, reinforcement: false };
}

function formatLessonForStudent(row: Data, progressRow?: Data): Data {
  const rawAdaptations = Array.isArray(row.adaptations) ? row.adaptations : [];
  const adaptationMap: Record<string, string> = {};
  for (const r of rawAdaptations) {
    if (r?.review_status === "approved" && r?.enabled) {
      adaptationMap[r.adaptation_type] = r.teacher_edited_output || r.ai_generated_output || "";
    }
  }
  const { qs, reinforcement } = activeExerciseSet(row, progressRow);
  return {
    id: Number(row.id),
    level: row.level,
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
    adaptations: adaptationMap,
    questions: qs.map((q) => q.slice(0, 2)),
    reinforcement,
    progress: progressRow
      ? {
          completion_pct: progressRow.completion_pct,
          attempts: progressRow.attempts,
          recommendation:
            progressRow.review_status === "approved"
              ? progressRow.teacher_override || progressRow.recommended_next_step || ""
              : "",
        }
      : {},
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
  const cleanPath = path.split("?")[0];
  const m = method.toUpperCase();

  // --- Auth endpoints ---
  if (cleanPath === "/auth/me" && m === "GET") {
    return requireUser();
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

  if (cleanPath === "/materials" && m === "GET") {
    let q = sb().from("lessons").select("*").order("id", { ascending: true });
    if (!isTeacher) q = q.eq("status", "approved");
    const { data: rows, error } = await q;
    if (error) throw new ApiError("Gagal memuat daftar materi.", 500);
    if (isTeacher) {
      return (rows || []).map(formatLessonForTeacher);
    }
    const { data: progRows } = await sb()
      .from("learning_progress")
      .select("*")
      .eq("student_id", user.id);
    const progMap = new Map<number, Data>();
    for (const p of progRows || []) {
      progMap.set(Number(p.lesson_id), p);
    }
    return (rows || []).map((row) => formatLessonForStudent(row, progMap.get(Number(row.id))));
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
    const subject =
      rawSubject.toUpperCase().startsWith("SD ") || rawSubject.toUpperCase().startsWith("SMP ")
        ? rawSubject
        : `${explicitLevel} · ${rawSubject}`;
    if (!title || !rawSubject || !topic || !originalContent) {
      throw new ApiError("Lengkapi judul, mata pelajaran, topik, dan isi materi.", 422);
    }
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
    const questions = Array.isArray(body?.questions) ? body.questions : [];
    const { data: inserted, error } = await sb()
      .from("lessons")
      .insert({
        teacher_id: user.id,
        level: explicitLevel,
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
    if (error || !row) throw new ApiError("Materi tidak tersedia.", 404);
    if (isTeacher) return formatLessonForTeacher(row);
    const { data: p } = await sb()
      .from("learning_progress")
      .select("*")
      .eq("student_id", user.id)
      .eq("lesson_id", mid)
      .maybeSingle();
    return formatLessonForStudent(row, p || undefined);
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
    const { data: updated, error: updErr } = await sb()
      .from("lessons")
      .update({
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
    const { data: lessonRow, error: lErr } = await sb()
      .from("lessons")
      .select("*")
      .eq("id", mid)
      .eq("status", "approved")
      .maybeSingle();
    if (lErr || !lessonRow) throw new ApiError("Materi tidak tersedia.", 404);

    const { data: existingProg } = await sb()
      .from("learning_progress")
      .select("*")
      .eq("student_id", user.id)
      .eq("lesson_id", mid)
      .maybeSingle();

    const { qs, reinforcement } = activeExerciseSet(lessonRow, existingProg || undefined);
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

    const payload = {
      quiz_score: score,
      completion_pct: completionPct,
      attempts: tries,
      recommended_next_step: suggestion,
      teacher_override: "",
      review_status: "pending",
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
    return { score, correct, attempts: tries };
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
    const [{ data: lessonsData }, { data: studentsData }, { data: progData }] =
      await Promise.all([
        sb().from("lessons").select("id, title, subject, level, status, updated_at"),
        sb()
          .from("user_accounts")
          .select("id, username, full_name, consent_active")
          .eq("role", "student")
          .eq("consent_active", true),
        sb().from("learning_progress").select("*"),
      ]);
    const issued = lessonsData || [];
    const students = studentsData || [];
    const ps = progData || [];
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = ps.filter((p) => new Date(p.updated_at).getTime() >= weekAgo);
    const approvedLessonCount = Math.max(
      issued.filter((x) => x.status === "approved").length,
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
