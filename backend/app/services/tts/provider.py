import os
import re
import tempfile
import threading
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
from typing import Protocol

from app.core.security import require
from app.db.models import storage

DEFAULT_FEMALE_VOICE = "af_heart"


def resolve_female_voice(voice: str | None) -> str:
    candidate = (voice or "").strip()
    if re.fullmatch(r"[a-z]f_[a-z0-9]+", candidate):
        return candidate
    env_voice = os.getenv("KOKORO_VOICE", DEFAULT_FEMALE_VOICE).strip()
    if re.fullmatch(r"[a-z]f_[a-z0-9]+", env_voice):
        return env_voice
    return DEFAULT_FEMALE_VOICE


class TTSProvider(Protocol):
    def render(self, text: str, path: Path, voice: str, speed: float, lang: str): ...


class KokoroTTSProvider:
    @staticmethod
    @lru_cache(maxsize=4)
    def pipeline(lang):
        from kokoro import KPipeline

        return KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")

    def render(self, text, path, voice, speed, lang):
        import numpy as np
        import soundfile as sf

        parts = []
        pipe = self.pipeline(lang)
        for paragraph in text.splitlines():
            if not paragraph.strip():
                continue
            if parts:
                parts.append(np.zeros(3600, dtype=np.float32))
            for _, _, audio in pipe(paragraph, voice=voice, speed=speed):
                if audio is not None:
                    parts.append(np.asarray(audio, dtype=np.float32))
        require(parts, "Model tidak menghasilkan suara.", 503)
        sf.write(path, np.concatenate(parts), 24000, format="WAV")


class MockTTSProvider:
    def render(self, text, path, voice, speed, lang):
        import wave

        with wave.open(str(path), "wb") as out:
            out.setparams((1, 2, 24000, 0, "NONE", "not compressed"))
            out.writeframes(bytes(12000))


locks = [threading.Lock() for _ in range(32)]


def synthesize(text, speed, voice, lang):
    import wave

    name = os.getenv("TTS_PROVIDER", "kokoro")
    require(
        name in ("kokoro", "mock", "hybrid", "browser"),
        "Penyedia suara tidak tersedia.",
        503,
    )
    normalized = "\n".join(" ".join(p.split()) for p in text.splitlines() if p.strip())
    if name == "browser" or (name == "hybrid" and lang in ("id", "id-ID", "i-id")):
        return dict(
            provider="browser",
            audio_url=None,
            cached=False,
            cache_key=None,
            duration_sec=None,
        )
    lang = os.getenv("KOKORO_LANG_CODE", "a") if lang in ("id", "id-ID") else lang
    require(
        lang in "abefhijpz"
        and len(lang) == 1
        and re.fullmatch(r"[a-z]{2}_[a-z0-9]+", voice),
        "Suara atau bahasa tidak valid.",
        422,
    )
    voice = resolve_female_voice(voice)
    key = sha256(f"{name}:{lang}:{voice}:{speed:.2f}:{normalized}".encode()).hexdigest()
    directory = storage / "tts_cache"
    directory.mkdir(exist_ok=True)
    dest = directory / (key + ".wav")
    with locks[int(key[:2], 16) % len(locks)]:
        cached = dest.is_file()
        if not cached:
            with tempfile.NamedTemporaryFile(
                dir=directory, suffix=".wav", delete=False
            ) as f:
                tmp = Path(f.name)
            try:
                provider = MockTTSProvider() if name == "mock" else KokoroTTSProvider()
                provider.render(normalized, tmp, voice, speed, lang)
                os.replace(tmp, dest)
            finally:
                tmp.unlink(missing_ok=True)
        with wave.open(str(dest)) as audio:
            duration = audio.getnframes() / audio.getframerate()
    return dict(
        audio_url=f"/api/v1/tts/audio/{key}.wav",
        cache_key=key,
        cached=cached,
        duration_sec=duration,
        provider=name,
    )
