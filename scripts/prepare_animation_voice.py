"""Rebuild the Indonesian-only data bundle for the offline eSpeak NG worker."""
import io
import json
import re
import tarfile
import urllib.request
from pathlib import Path

package = "https://registry.npmjs.org/@echogarden/espeak-ng-emscripten/-/espeak-ng-emscripten-0.3.5.tgz"
dest = Path(__file__).resolve().parents[1] / "frontend/public/narasi-lokal"
dest.mkdir(exist_ok=True)
with urllib.request.urlopen(package) as response, tarfile.open(fileobj=io.BytesIO(response.read()), mode="r:gz") as archive:
    script = archive.extractfile("package/espeak-ng.js").read().decode()
    data = archive.extractfile("package/espeak-ng.data").read()
    (dest / "COPYING.txt").write_bytes(archive.extractfile("package/COPYING").read())
keep = {"en_dict", "id_dict", "intonations", "lang/gmw/en", "lang/poz/id", "phondata", "phonindex", "phontab", "voices/!v/f3"}
files = []
payload = bytearray()
for path, start, end in re.findall(r'\{filename:"([^"]+)",start:(\d+),end:(\d+)\}', script):
    if path.removeprefix("/usr/share/espeak-ng-data/") not in keep:
        continue
    offset = len(payload)
    payload.extend(data[int(start):int(end)])
    files.append({"filename":path, "start":offset, "end":len(payload)})
assert len(files) == len(keep)
metadata = json.dumps({"files":files, "remote_package_size":len(payload)}, separators=(",",":"))
script, count = re.subn(r"loadPackage\(\{files:\[.*?\],remote_package_size:\d+\}\)", "loadPackage("+metadata+")", script, count=1)
assert count == 1
(dest/"espeak-ng.js").write_text("// Data-package index reduced to Indonesian, English and the f3 voice for EduAble.\n"+script)
(dest/"espeak-ng.data").write_bytes(payload)
