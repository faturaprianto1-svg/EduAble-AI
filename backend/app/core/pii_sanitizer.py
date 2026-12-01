import re


def clean(text, names=()):
    for name in sorted(filter(None, names), key=len, reverse=True):
        text = re.sub(re.escape(name), "[siswa]", text, flags=re.I)
    for pattern in (
        r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",
        r"(?:\+?\d[ .()-]*){7,}",
        r"https?://\S+",
    ):
        text = re.sub(pattern, "[disamarkan]", text, flags=re.I)
    return text
