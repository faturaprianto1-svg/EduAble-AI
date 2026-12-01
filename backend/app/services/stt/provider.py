import os
from functools import lru_cache


@lru_cache
def model():
    from faster_whisper import WhisperModel

    return WhisperModel(
        os.getenv("WHISPER_MODEL", "small"), device="cpu", compute_type="int8"
    )


def transcribe(path, transcript):
    if path and os.getenv("STT_PROVIDER") == "whisper":
        parts, _ = model().transcribe(str(path), language="id")
        return "\n".join(f"[{s.start:.2f}-{s.end:.2f}] {s.text.strip()}" for s in parts)
    return (
        transcript.strip()
        or "Guru, dengarkan rekaman lalu isi teks dan waktu setiap segmen dalam format [0.00-5.00] teks."
    )
