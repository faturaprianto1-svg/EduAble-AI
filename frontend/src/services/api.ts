import { ApiError, type Data, type User } from "./types";
import {
  hasSupabase,
  signoutSupabase,
  supabaseApi,
} from "./supabaseBackend";

export { ApiError, hasSupabase, type Data, type User };
export const downloadable = import.meta.env.VITE_BROWSER_DEMO === "1";
export const hosted = import.meta.env.VITE_BROWSER_DEMO === "1" && !hasSupabase;

let worker: Worker | undefined;
let next = 0;
const pending = new Map<
  number,
  { resolve: (value: any) => void; reject: (e: Error) => void }
>();

export function credentials() {
  return sessionStorage.getItem("eduable.token") || "";
}

export function signout() {
  sessionStorage.removeItem("eduable.token");
  sessionStorage.removeItem("eduable.user");
  clearLessons();
  if (hasSupabase) void signoutSupabase();
}

export function clearLessons() {
  for (const k of Object.keys(sessionStorage))
    if (k.startsWith("eduable.lesson.") || k.startsWith("eduable.level."))
      sessionStorage.removeItem(k);
}

function local(path: string, method: string, body?: Data): Promise<any> {
  if (!worker) {
    worker = new Worker("/demo-worker.js");
    worker.onmessage = ({ data }) => {
      const p = pending.get(data.id);
      if (p) {
        pending.delete(data.id);
        data.error
          ? p.reject(new ApiError(data.error, data.status))
          : p.resolve(data.value);
      }
    };
    worker.onerror = () => {
      for (const p of pending.values())
        p.reject(new Error("Demo gagal dimuat. Silakan coba kembali."));
      pending.clear();
      worker?.terminate();
      worker = undefined;
    };
  }
  const id = ++next;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, path, method, body, token: credentials() });
  });
}

export async function api(
  path: string,
  method = "GET",
  body?: Data,
): Promise<any> {
  if (hasSupabase) return supabaseApi(path, method, body);
  if (hosted) return local(path, method, body);
  const response = await fetch("/api/v1" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + credentials(),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) clearLessons();
    const e = await response.json().catch(() => ({}));
    throw new ApiError(
      e.detail || "Permintaan belum berhasil. Coba lagi.",
      response.status,
    );
  }
  return response.json();
}

export async function blobURL(path: string): Promise<string> {
  if (!path.startsWith("/api/v1/")) return path;
  if (hosted) {
    const b64 = await local(path.slice(7), "GET");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes]));
  }
  const res = await fetch(path, {
    headers: { Authorization: "Bearer " + credentials() },
  });
  if (!res.ok) throw Error("Media belum tersedia.");
  return URL.createObjectURL(await res.blob());
}

export function asData(file: File): Promise<string> {
  if (file.size > 5000000)
    return Promise.reject(new Error("Ukuran maksimum 5 MB."));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("Berkas gagal dibaca."));
    r.readAsDataURL(file);
  });
}
