/* The hosted demo runs the Python domain locally. Its data is isolated to this tab. */
let ready;
async function initialize() {
  importScripts("/engine/pyodide.js");
  const py = await loadPyodide({ indexURL: "/engine/" });
  await py.loadPackage(["sqlalchemy", "hashlib", "sqlite3", "ssl"]);
  const response = await fetch("/engine/app.zip");
  if (!response.ok) throw Error("Paket demo gagal dimuat.");
  py.unpackArchive(await response.arrayBuffer(), "zip");
  py.runPython(`
import os, json, base64, sys
os.environ["TTS_PROVIDER"]="browser"
from app.api.v1.router import dispatch
from app.core.security import Problem
from app.db.models import meta,engine,storage
from app.db.seed import seed
meta.create_all(engine)
seed()
def invoke(method,path,bearer,raw):
    try:
        if path.startswith("/media/"):
            from app.core.security import identity, class_ids, require, student_access
            from app.db.models import materials, rows
            with engine.begin() as c:
                u=identity(c,bearer)
                if u["role"]=="student": student_access(c,u,u["id"])
                require(any("/api/v1"+path in m["media_urls"].values() and (u["role"] in ("teacher","gpk") or m["status"]=="approved") for m in rows(c,materials,materials.c.class_id.in_(class_ids(c,u)))))
            value=base64.b64encode((storage/"uploads"/path.split("/")[-1]).read_bytes()).decode()
        else:
            value=dispatch(method,path,bearer,json.loads(raw))
        return json.dumps({"status":200,"value":value},default=str)
    except Problem as e: return json.dumps({"status":e.status,"error":e.message})
`);
  return py;
}
self.onmessage = async ({ data }) => {
  try {
    if (!ready)
      ready = initialize().catch((e) => {
        ready = undefined;
        throw e;
      });
    const py = await ready;
    const run = py.globals.get("invoke");
    try {
      self.postMessage({
        id: data.id,
        ...JSON.parse(
          run(
            data.method,
            data.path,
            data.token,
            JSON.stringify(data.body || {}),
          ),
        ),
      });
    } finally {
      run.destroy();
    }
  } catch (e) {
    console.error(e);
    self.postMessage({
      id: data.id,
      status: 503,
      error: "Demo belum dapat dimuat. Periksa koneksi lalu coba lagi.",
    });
  }
};
