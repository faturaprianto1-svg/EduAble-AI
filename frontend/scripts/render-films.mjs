// Compile the same drawings used by the browser player. Only the selected film
// is fetched by the browser. Do not put the complete library in the PWA cache.
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { tmpdir, availableParallelism } from "node:os";
import { join } from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { build } from "esbuild";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import woff from "wawoff2";
import initVoice from "../public/narasi-lokal/espeak-ng.js";

const dir = "src/components/animated";
const output = process.env.FILM_DIR || "dist/films";
const scratch = mkdtempSync(join(tmpdir(), "eduable-"));
const bundle = await build({
  stdin: {
    contents:
      'export * from "./spokenCaption"; export * from "./film"; export * from "./lessons"',
    resolveDir: join(process.cwd(), dir),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
globalThis.Path2D = Path2D;
const { paintFilm, lessons, canonicalLessons, spokenScene } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
const special = Object.fromEntries(
  Object.entries(canonicalLessons).map(([id, [, hash]]) => [hash, id]),
);
// Build hosts often have no fallback fonts for pi, vowel marks or arrows.
for (const [name, path] of [
  ["Noto Greek", "@fontsource/noto-sans/files/noto-sans-greek-700-normal"],
  [
    "Atkinson Extended",
    "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-ext-wght-normal",
  ],
  [
    "Bricolage Grotesque",
    "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal",
  ],
  [
    "Atkinson Hyperlegible Next Variable",
    "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal",
  ],
]) {
  const bytes = await woff.decompress(
    readFileSync("node_modules/" + path + ".woff2"),
  );
  if (!GlobalFonts.register(Buffer.from(bytes), name))
    throw Error("Cannot load " + name);
}
const engine = await initVoice();
const voice = new engine.eSpeakNGWorker();
voice.set_voice("id+f3");
// Keep the same eSpeak voice and default cadence as narasi-lokal/worker.js.
const samples = JSON.parse(
  readFileSync("src/services/sampleAudio.json", "utf8"),
);
const sampleRate = voice.get_samplerate();
const timeBase = 30;
const subjects = {
  ipa: "IPA",
  ips: "IPS",
  ipas: "IPAS",
  pjok: "PJOK",
  koding_ka: "Koding dan KA",
  pendidikan_agama: "Pendidikan Agama Islam",
};
function subjectName(key, variant) {
  if (subjects[key]) return subjects[key];
  const name =
    key === "seni_budaya"
      ? variant
      : key === "prakarya"
        ? "prakarya_" + variant
        : key;
  return name.replaceAll("_", " ").replace(/\b[a-z]/g, (l) => l.toUpperCase());
}
function films() {
  const all = [];
  for (let g = 1; g <= 9; g++) {
    const catalog = JSON.parse(
      readFileSync(`${dir}/catalog/grade-${g}.json`, "utf8"),
    );
    for (const [key, [hash, concepts]] of Object.entries(catalog)) {
      const [, , , subject, variant, , n] = key.split(":");
      const topic = special[hash] || null;
      const lesson = topic
        ? lessons[topic]
        : {
            name: concepts[0][0],
            grade: g,
            module: Number(n),
            subject: subjectName(subject, variant),
            frames: concepts.map(([label, caption, example]) => ({
              title: label.charAt(0).toUpperCase() + label.slice(1),
              caption,
              example,
            })),
          };
      all.push({ key, hash, topic, lesson });
    }
  }
  if (new Set(all.map((f) => f.hash)).size !== all.length)
    throw Error("Duplicate film identifier");
  if (all.filter((f) => f.topic).length !== Object.keys(lessons).length)
    throw Error("Check featured lesson signatures");
  return all.sort((a, b) => Number(!!b.topic) - Number(!!a.topic));
}
function soundtrack(lesson) {
  const chunks = [],
    duration = [];
  for (const frame of lesson.frames) {
    let length = 0;
    const pcm = [];
    const text = spokenScene(frame);
    const recording = samples[text];
    if (recording) {
      // Reuse the interactive recording when a lesson ships with one.
      const data = execFileSync(
        ffmpeg.path,
        [
          "-loglevel",
          "error",
          "-i",
          "public" + recording,
          "-ac",
          "1",
          "-ar",
          String(sampleRate),
          "-f",
          "s16le",
          "pipe:1",
        ],
        { maxBuffer: 8 * 1024 * 1024 },
      );
      pcm.push(data);
      length = data.length / 2;
    } else {
      voice.synthesize(text, (samples) => {
        if (samples.length)
          pcm.push(
            Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength),
          );
        length += samples.length;
      });
    }
    if (!length) throw Error("No narration for " + frame.title);
    const ticks = Math.ceil(
      Math.max(
        3.2,
        length / sampleRate + 0.75,
        text.split(/\s+/).length * 0.44 + 0.6,
      ) * timeBase,
    );
    duration.push(ticks);
    const padding = (ticks * sampleRate) / timeBase - length;
    const lead = Math.round(0.24 * sampleRate);
    chunks.push(
      Buffer.alloc(lead * 2),
      ...pcm,
      Buffer.alloc((padding - lead) * 2),
    );
  }
  return { pcm: Buffer.concat(chunks), duration };
}

async function render({ hash, topic, lesson }, lane) {
  const { pcm, duration } = soundtrack(lesson);
  const audioPath = join(scratch, lane + ".pcm");
  writeFileSync(audioPath, pcm);
  const size = topic ? 1280 : 768;
  const canvas = createCanvas(size, (size * 9) / 16);
  const ctx = canvas.getContext("2d");
  const frames = [];
  let offset = 0;
  const starts = [];
  // Uniform cadence on the full demonstrations. For the book, sample the
  // page entrance closely, then hold the text while the illustration moves.
  let expression = 0;
  const parts = [];
  for (const [index, ticks] of duration.entries()) {
    starts.push(offset / timeBase);
    const count = topic ? Math.floor(ticks / 2) : 24;
    const first = frames.length;
    const at = (n) =>
      topic
        ? 2 * n
        : n < 10
          ? n * 2
          : 20 + Math.floor(((n - 10) * (ticks - 20)) / (count - 10));
    for (let n = 0; n < count; n++) {
      const time = at(n);
      frames.push([index, Math.min(1, time / (ticks - 1))]);
    }
    const N = `(N-${first})`;
    const pts = topic
      ? `2*${N}`
      : `if(lt(${N},10),2*${N},20+floor((${N}-10)*${ticks - 20}/${count - 10}))`;
    parts.push([frames.length, offset + "+" + pts]);
    offset += ticks;
  }
  // Give the final still its exact display duration, including the narration tail.
  frames.push([duration.length - 1, 1]);
  expression = offset - 1;
  for (const [until, pts] of parts.reverse())
    expression = `if(lt(N,${until}),${pts},${expression})`;
  const path = join(output, hash + ".mp4");
  const child = spawn(
    ffmpeg.path,
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "rawvideo",
      "-pixel_format",
      "rgba",
      "-video_size",
      size + "x" + canvas.height,
      "-framerate",
      String(timeBase),
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      String(sampleRate),
      "-ac",
      "1",
      "-i",
      audioPath,
      "-filter_threads",
      "1",
      "-vf",
      `setpts='${expression}'`,
      "-vsync",
      "vfr",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-threads",
      "1",
      // Keep decode order equal to display order for variable-length holds.
      // Otherwise MP4 players can trim the last caption before audio ends.
      "-bf",
      topic ? "2" : "0",
      "-preset",
      topic ? "veryfast" : "superfast",
      "-crf",
      topic ? "21" : "25",
      "-c:a",
      "aac",
      "-b:a",
      "40k",
      "-aac_coder",
      "fast",
      "-movflags",
      "+faststart",
      path,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = once(child, "close");
  child.stdin.on("error", () => {});
  for (const [index, t] of frames) {
    paintFilm(ctx, lesson, topic, index, t);
    if (!child.stdin.write(canvas.data())) await once(child.stdin, "drain");
  }
  child.stdin.end();
  const [code] = await done;
  if (code !== 0) throw Error("Failed to encode " + hash);
  const mp4 = readFileSync(path);
  for (const tag of ["ftyp", "moov", "avc1", "mp4a", "mdat"]) {
    if (!mp4.includes(tag)) throw Error(hash + " missing MP4 tag " + tag);
  }
  // FFmpeg writes two version-0 media headers for these short MP4 files.
  // Reject a truncated track before publishing any chapter timings.
  let header = 0;
  for (let stream = 0; stream < 2; stream++) {
    header = mp4.indexOf("mdhd", header + 1);
    if (header < 0 || mp4[header + 4] !== 0)
      throw Error("Invalid media header for " + hash);
    const seconds =
      mp4.readUInt32BE(header + 20) / mp4.readUInt32BE(header + 16);
    if (
      !Number.isFinite(seconds) ||
      Math.abs(seconds - offset / timeBase) > 0.2
    )
      throw Error("Incorrect media duration for " + hash);
  }
  return [...starts, offset / timeBase].map((n) => Number(n.toFixed(3)));
}

mkdirSync(output, { recursive: true });
const all = films();
const tasks =
  process.argv.length > 2
    ? all.filter((f) =>
        process.argv
          .slice(2)
          .some((q) => f.hash === q || f.topic === q || f.key.includes(q)),
      )
    : all;
if (!tasks.length) throw Error("No matching modules");
const start = Date.now();
const manifest = {};
let next = 0,
  completed = 0;
async function renderLane(lane) {
  while (next < tasks.length) {
    const task = tasks[next++];
    manifest[task.hash] = await render(task, lane);
    if (++completed % 25 === 0 || completed === tasks.length)
      console.log(
        completed +
          "/" +
          tasks.length +
          " films in " +
          Math.round((Date.now() - start) / 1000) +
          "s",
      );
  }
}
try {
  await Promise.all(
    Array.from({ length: Math.min(3, availableParallelism()) }, (_, i) =>
      renderLane(i),
    ),
  );
  writeFileSync(join(output, "times.json"), JSON.stringify(manifest));
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
