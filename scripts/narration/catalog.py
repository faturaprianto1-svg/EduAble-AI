"""Build and verify the reusable Indonesian soundtrack for the film catalog."""

import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
REPO = "faturaprianto1-svg/EduAble-AI"
MODEL = "id_ID-news_tts-medium.onnx"
MODEL_URL = (
    "https://huggingface.co/rhasspy/piper-voices/resolve/"
    "890beba2eedb4aa016bdea94cd4f8b0b47dfd359/id/id_ID/news_tts/medium/"
)
FILES = {
    MODEL: "8c57c071ceef15308b56d7a6860b096d4c85d18195ad62fb118bfa7e7e48163f",
    MODEL + ".json": "aaf5db003f2cfcd478340b52abe7cdea2f68dbdfe503c677f03470fa4f90b8fd",
}
SHARDS = 16
SAMPLE_RATE = 22050
PER_FRAME = SAMPLE_RATE // 30
SILENCE = bytes(2 * PER_FRAME)
CREDIT = "EduAble AI | Piper id_ID-news_tts-medium | INDspeech_NEWS_TTS, Sakti et al., ATR | CC BY-NC-SA 4.0"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def script_id(lines):
    return digest(json.dumps(lines, ensure_ascii=False, separators=(",", ":")).encode())


def catalog():
    raw = subprocess.check_output(
        ["node", "--experimental-strip-types", str(HERE / "catalog.mjs")]
    )
    return json.loads(raw)


def version(lessons):
    # A change to the speech script or synthesis settings gets its own tag.
    data = json.dumps(lessons, ensure_ascii=False, sort_keys=True).encode()
    return (
        "narasi-id-"
        + digest(
            data
            + Path(__file__).read_bytes()
            + (HERE / "requirements.txt").read_bytes()
        )[:16]
    )


def download(url, target, checksum=None):
    if not target.is_file() or (checksum and digest(target.read_bytes()) != checksum):
        subprocess.run(
            [
                "curl",
                "--fail",
                "--silent",
                "--show-error",
                "--location",
                "--retry",
                "4",
                "--connect-timeout",
                "15",
                "--max-time",
                "240",
                "--output",
                str(target) + ".tmp",
                url,
            ],
            check=True,
        )
        Path(str(target) + ".tmp").replace(target)
    if checksum and digest(target.read_bytes()) != checksum:
        raise ValueError("Unexpected checksum for " + target.name)


def prepare_voice(work):
    import onnxruntime as ort
    from piper_tts import PiperConfig, PiperVoice, SynthesisConfig

    for name, checksum in FILES.items():
        download(MODEL_URL + name, work / name, checksum)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 1
    opts.inter_op_num_threads = 1
    opts.add_session_config_entry("session.intra_op.allow_spinning", "0")
    model = ort.InferenceSession(
        str(work / MODEL), opts, providers=["CPUExecutionProvider"]
    )
    voice = PiperVoice(
        model, PiperConfig.from_dict(json.loads((work / (MODEL + ".json")).read_text()))
    )
    settings = SynthesisConfig(
        length_scale=1.04,
        noise_scale=0.48,
        noise_w_scale=0.32,
        volume=0.89,
        sentence_silence=0.19,
    )
    return voice, settings


def pronounce(text):
    units = {
        "mm": "milimeter",
        "km": "kilometer",
        "cm": "sentimeter",
        "m": "meter",
        "kg": "kilogram",
    }
    text = re.sub(r"(?<=\d)\s*(cm|mm|km|kg|m)\b", lambda m: " " + units[m[1]], text)
    text = re.sub(r"(?<=\d)-(?=\d)", " sampai ", text)
    return text.replace(" pi x r", " pi kali er").replace(" & ", " dan ")


def synthesize(voice, settings, lines, target):
    from imageio_ffmpeg import get_ffmpeg_exe
    import numpy as np

    data = bytearray()
    ticks = []
    for line in lines:
        chunks = [
            part.audio_int16_bytes
            for part in voice.synthesize(pronounce(line), settings)
        ]
        pcm = b"".join(chunks)
        samples = np.frombuffer(pcm, dtype="<i2")
        if len(samples) < SAMPLE_RATE // 4 or np.max(samples) < 1200:
            raise ValueError("Silent scene in " + target.name)
        # Pad to video ticks so seeking always starts just before a spoken word.
        frames = max(96, (len(samples) + PER_FRAME - 1) // PER_FRAME + 21)
        data.extend(SILENCE * 6)
        data.extend(pcm)
        data.extend(bytes((frames - 6) * len(SILENCE) - len(pcm)))
        ticks.append(frames)
    subprocess.run(
        [
            get_ffmpeg_exe(),
            "-loglevel",
            "error",
            "-y",
            "-threads",
            "1",
            "-f",
            "s16le",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-c:a",
            "aac",
            "-b:a",
            "64k",
            "-metadata",
            "comment=" + CREDIT,
            "-movflags",
            "+faststart",
            str(target),
        ],
        input=data,
        check=True,
    )
    return {
        "script": script_id(lines),
        "ticks": ticks,
        "sha256": digest(target.read_bytes()),
    }


def archive_name(index):
    return f"narasi-{index:02d}.zip"


def shard_keys(lessons, index):
    return sorted(lessons)[index::SHARDS]


def render(lessons, dest, selected, index, workers):
    with tempfile.TemporaryDirectory(dir=dest) as folder:
        stage = Path(folder)
        # One isolated voice per worker. ONNX sessions run single threaded.
        for name, checksum in FILES.items():
            download(MODEL_URL + name, dest / name, checksum)

        def render_part(keys):
            voice, settings = prepare_voice(dest)
            result = {}
            for key in keys:
                result[key] = synthesize(
                    voice, settings, lessons[key], stage / (key + ".m4a")
                )
                print("Rendered", key, flush=True)
            return result

        with ThreadPoolExecutor(max_workers=workers) as pool:
            groups = pool.map(
                render_part, [selected[i::workers] for i in range(workers)]
            )
            entries = {key: item for group in groups for key, item in group.items()}
        if index is None:
            for path in stage.glob("*.m4a"):
                path.replace(dest / path.name)
            (dest / "manifest.json").write_text(json.dumps(entries))
        else:
            with ZipFile(dest / archive_name(index), "w") as out:
                out.writestr("manifest.json", json.dumps(entries))
                for key in selected:
                    out.write(stage / (key + ".m4a"), key + ".m4a")


def fetch(lessons, dest):
    tag = version(lessons)

    def unpack(index):
        name = archive_name(index)
        with tempfile.TemporaryDirectory(dir=dest) as folder:
            target = Path(folder) / name
            download(
                f"https://github.com/{REPO}/releases/download/{tag}/{name}", target
            )
            with ZipFile(target) as archive:
                entries = json.loads(archive.read("manifest.json"))
                if set(entries) != set(shard_keys(lessons, index)):
                    raise ValueError("Missing films in " + name)
                for key, item in entries.items():
                    if item["script"] != script_id(lessons[key]):
                        raise ValueError("Outdated script for " + key)
                    filename = key + ".m4a"
                    if archive.getinfo(filename).file_size > 10_000_000:
                        raise ValueError("Invalid audio size")
                    data = archive.read(filename)
                    if digest(data) != item["sha256"]:
                        raise ValueError("Soundtrack checksum mismatch for " + key)
                    (dest / filename).write_bytes(data)
                print("Verified", name, flush=True)
                return entries

    with ThreadPoolExecutor(max_workers=4) as pool:
        entries = {
            key: item
            for group in pool.map(unpack, range(SHARDS))
            for key, item in group.items()
        }
    (dest / "manifest.json").write_text(json.dumps(entries))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("version", "render", "fetch"))
    parser.add_argument(
        "--dir", type=Path, default=HERE.parents[1] / ".netlify" / "narasi"
    )
    parser.add_argument("--index", type=int, choices=range(SHARDS))
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--ids", nargs="+")
    args = parser.parse_args()
    lines = catalog()
    if args.command == "version":
        print(version(lines))
    else:
        args.dir.mkdir(exist_ok=True, parents=True)
        if args.command == "fetch":
            fetch(lines, args.dir)
        else:
            keys = args.ids if args.index is None else shard_keys(lines, args.index)
            if not keys or not set(keys) <= lines.keys():
                parser.error("Provide valid film IDs or a shard index")
            render(
                lines, args.dir, keys, args.index, min(len(keys), max(1, args.workers))
            )
