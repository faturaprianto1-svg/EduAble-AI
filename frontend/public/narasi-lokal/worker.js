import initialize from "./espeak-ng.js";

const ready = initialize().then((module) => {
  const voice = new module.eSpeakNGWorker();
  voice.set_voice("id+f3");
  return voice;
});

self.onmessage = async ({ data }) => {
  try {
    const voice = await ready;
    const chunks = [];
    voice.synthesize(data.text, (samples) => {
      if (samples.length) chunks.push(samples);
    });
    const length = chunks.reduce((count, part) => count + part.length, 0);
    if (!length) throw Error("Audio kosong");
    const result = new ArrayBuffer(44 + 2 * length);
    const view = new DataView(result);
    const ascii = (pos, str) => {
      for (let i = 0; i < str.length; i++)
        view.setUint8(pos + i, str.charCodeAt(i));
    };
    const rate = voice.get_samplerate();
    ascii(0, "RIFF");
    view.setUint32(4, 36 + length * 2, true);
    ascii(8, "WAVE");
    ascii(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    ascii(36, "data");
    view.setUint32(40, length * 2, true);
    const pcm = new Int16Array(result, 44);
    let offset = 0;
    for (const chunk of chunks) {
      pcm.set(chunk, offset);
      offset += chunk.length;
    }
    self.postMessage({ id: data.id, wav: result }, [result]);
  } catch {
    self.postMessage({ id: data.id, error: true });
  }
};
