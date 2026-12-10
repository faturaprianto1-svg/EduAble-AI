let worker: Worker | undefined;
let sequence = 0;
const waiting = new Map<
  number,
  { resolve: (url: string) => void; reject: (error: Error) => void }
>();

export function localVoiceUrl(text: string): Promise<string> {
  if (!worker) {
    worker = new Worker("/narasi-lokal/worker.js", { type: "module" });
    worker.onmessage = ({ data }) => {
      const request = waiting.get(data.id);
      if (!request) return;
      waiting.delete(data.id);
      if (data.error) request.reject(Error("Narasi lokal belum tersedia."));
      else
        request.resolve(
          URL.createObjectURL(new Blob([data.wav], { type: "audio/wav" })),
        );
    };
    worker.onerror = () => {
      for (const request of waiting.values())
        request.reject(Error("Narasi lokal belum tersedia."));
      waiting.clear();
      worker?.terminate();
      worker = undefined;
    };
  }
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker!.postMessage({ id, text });
  });
}
