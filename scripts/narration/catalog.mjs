// This build input contains only public, built-in lessons, never teacher drafts.
import { readFileSync } from "node:fs";
import {
  canonicalLessons,
  lessons,
} from "../../frontend/src/components/animated/lessons.ts";
import { spokenScene } from "../../frontend/src/components/animated/spokenCaption.ts";

const featured = new Map(
  Object.entries(canonicalLessons).map(([name, [, id]]) => [
    id,
    lessons[name].frames,
  ]),
);
const catalog = {};
for (let grade = 1; grade <= 9; grade++) {
  const path = new URL(
    "../../frontend/src/components/animated/catalog/grade-" + grade + ".json",
    import.meta.url,
  );
  for (const [id, items] of Object.values(
    JSON.parse(readFileSync(path, "utf8")),
  )) {
    if (catalog[id] || !/^[0-9a-f]{1,8}$/.test(id))
      throw Error("Invalid film ID: " + id);
    const frames =
      featured.get(id) ||
      items.map(([, caption, example]) => ({ caption, example }));
    catalog[id] = frames.map(spokenScene);
  }
}
process.stdout.write(JSON.stringify(catalog));
