"""Create Indonesian synthetic female narration for the two demo captions (espeakng-loader)."""

import ctypes as C
import json
import sys
import wave
from pathlib import Path

from espeakng_loader import get_data_path, get_library_path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
from app.db.content import LESSONS

lib = C.CDLL(get_library_path())
rate = lib.espeak_Initialize(2, 0, str(Path(get_data_path()).parent).encode(), 0)
if rate <= 0 or not any(
    lib.espeak_SetVoiceByName(name) == 0 for name in (b"id+f3", b"id+f2", b"id+f4", b"id")
):
    raise RuntimeError("Indonesian female voice unavailable")
frames = []
callback_type = C.CFUNCTYPE(C.c_int, C.POINTER(C.c_short), C.c_int, C.c_void_p)


@callback_type
def callback(ptr, length, events):
    if ptr and length:
        frames.append(C.string_at(ptr, length * 2))
    return 0


lib.espeak_SetSynthCallback(callback)
captions = []
for i, lesson in enumerate(LESSONS, 1):
    samples = bytearray()
    segments = []
    for sentence in lesson["adaptations"]["caption"].split(". "):
        sentence = sentence.rstrip(".") + "."
        raw = sentence.encode() + b"\0"
        frames.clear()
        result = lib.espeak_Synth(raw, len(raw), 0, 1, 0, 1, None, None)
        if result != 0:
            raise RuntimeError(result)
        lib.espeak_Synchronize()
        start = len(samples) / (rate * 2)
        samples.extend(b"".join(frames))
        end = len(samples) / (rate * 2)
        segments.append(f"[{start:.2f}-{end:.2f}] {sentence}")
    with wave.open(str(root / f"frontend/public/rekaman-{i}.wav"), "wb") as audio:
        audio.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        audio.writeframes(samples)
    captions.append("\n".join(segments))
(root / "backend/app/db/narration.json").write_text(
    json.dumps(captions, ensure_ascii=False, indent=2)
)


# Ship a compact fallback for sample lessons on browsers without an Indonesian voice.
import hashlib
import re
import subprocess
import tempfile

audio_dir = root / "frontend/public/audio-demo"
audio_dir.mkdir(exist_ok=True)
index = {}
for lesson in LESSONS:
    texts = [
        lesson["original_content"],
        lesson["adaptations"]["alt_text"],
        lesson["adaptations"]["simplified"],
    ]
    texts.extend(q[0] + ". " + ". ".join(q[1]) for q in lesson["questions"])
    texts.extend(
        re.split(
            r"(?<=[.!?])\s+|\n+",
            lesson["original_content"] + " " + lesson["adaptations"]["simplified"],
        )
    )
    for text in filter(None, texts):
        if text in index:
            continue
        frames.clear()
        raw = text.encode() + b"\0"
        assert lib.espeak_Synth(raw, len(raw), 0, 1, 0, 1, None, None) == 0
        lib.espeak_Synchronize()
        file = hashlib.sha256(text.encode()).hexdigest()[:18] + ".mp3"
        with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
            with wave.open(tmp.name, "wb") as audio:
                audio.setparams((1, 2, rate, 0, "NONE", "not compressed"))
                audio.writeframes(b"".join(frames))
            subprocess.run(
                [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-y",
                    "-i",
                    tmp.name,
                    "-b:a",
                    "32k",
                    str(audio_dir / file),
                ],
                check=True,
            )
        index[text] = "/audio-demo/" + file
(root / "frontend/src/services/sampleAudio.json").write_text(
    json.dumps(index, ensure_ascii=False, indent=2)
)
