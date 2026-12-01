import os

from app.core.security import require


def describe(path):
    if path and os.getenv("VISION_PROVIDER") == "local_model":
        from .local import caption

        return caption(path)
    if path and os.getenv("VISION_PROVIDER") == "tesseract":
        import subprocess

        out = subprocess.run(
            ["tesseract", str(path), "stdout", "-l", os.getenv("OCR_LANG", "ind")],
            capture_output=True,
            text=True,
            timeout=45,
            check=True,
        ).stdout.strip()
        if out:
            return "Teks yang terdeteksi pada gambar: " + out[:4000]
    return "Gambar pendukung materi. Guru, tuliskan objek, hubungan antarbagian, dan informasi penting pada gambar ini."
