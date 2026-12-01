import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, LoaderCircle, X, Sparkles } from "lucide-react";
import { api, blobURL, type Data } from "../services/api";
export const roles: Record<string, string> = {
  teacher: "Guru",
  gpk: "Guru Pembimbing Khusus",
  student: "Siswa",
  parent: "Orang tua",
  admin: "Admin sekolah",
};
export const labels: Record<string, string> = {
  alt_text: "Deskripsi gambar",
  caption: "Teks keterangan",
  simplified: "Teks sederhana",
  summary: "Ringkasan tertulis",
};
export function subjectTone(subject = ""): "math" | "science" | "lang" | "social" {
  const s = subject.toLowerCase();
  if (s.includes("matematika")) return "math";
  if (s.includes("ipa")) return "science";
  if (s.includes("bahasa")) return "lang";
  return "social";
}
export const toneToTileColor = {
  math: "peach",
  science: "green",
  lang: "gold",
  social: "lilac",
} as const;
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon" aria-hidden="true">
        <BookOpen size={24} strokeWidth={2.4} />
        <i />
      </span>
      <span>
        EduAble <em>AI</em>
      </span>
    </span>
  );
}
export function AI() {
  return (
    <span className="ai">
      <Sparkles size={14} /> AI
    </span>
  );
}
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return children ? (
    <p
      className={"notice " + (error ? "error" : "")}
      role={error ? "alert" : "status"}
    >
      {children}
    </p>
  ) : null;
}
export function Busy() {
  return (
    <div className="busy" role="status">
      <LoaderCircle className="spin" /> Memuat…
    </div>
  );
}
export function useLoad<T = Data>(path: string, version = 0) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setData(null);
    setError("");
    if (path)
      api(path)
        .then((d) => {
          if (alive) setData(d);
        })
        .catch((e) => {
          if (alive) setError(e.message);
        });
    return () => {
      alive = false;
    };
  }, [path, version]);
  return { data, error };
}
export function useAction() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const active = useRef(false);
  async function run(fn: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    message,
    error,
    setMessage,
    run,
    feedback: (
      <>
        <Notice error>{error}</Notice>
        <Notice>{message}</Notice>
      </>
    ),
  };
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement as HTMLElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLInputElement>("input")?.focus();
    return () => {
      dialog?.close();
      before?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="heading-row">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon-btn" onClick={close} aria-label="Tutup">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function useMedia(path?: string) {
  const [url, set] = useState("");
  const [error, fail] = useState("");
  useEffect(() => {
    let alive = true,
      temp = "";
    set("");
    fail("");
    if (path)
      blobURL(path)
        .then((s) => {
          temp = s;
          if (alive) set(s);
          else if (s.startsWith("blob:")) URL.revokeObjectURL(s);
        })
        .catch((e) => {
          if (alive) fail(e.message);
        });
    return () => {
      alive = false;
      if (temp.startsWith("blob:")) URL.revokeObjectURL(temp);
    };
  }, [path]);
  return { url, error };
}
export function Title({
  kicker,
  title,
  description,
  action,
}: {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="title-row">
      <div>
        {kicker && <p className="eyebrow">{kicker}</p>}
        <h1>{title}</h1>
        {description && <p className="sub">{description}</p>}
      </div>
      {action}
    </header>
  );
}
export function Result({ error, data }: { error: string; data: unknown }) {
  return error ? <Notice error>{error}</Notice> : !data ? <Busy /> : null;
}
