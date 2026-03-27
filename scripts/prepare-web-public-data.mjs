import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "data", "rpg", "species.json");
const fallback = path.join(root, "data", "rpg", "species.sample.json");
const destDir = path.join(root, "web-rpg", "public", "data", "rpg");
const dest = path.join(destDir, "species.json");

fs.mkdirSync(destDir, { recursive: true });
if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  console.log("prepare-web-public-data: copied species.json for build");
} else if (fs.existsSync(fallback)) {
  fs.copyFileSync(fallback, dest);
  console.warn(
    "prepare-web-public-data: data/rpg/species.json missing; using species.sample.json for dev (run npm run sync:species for full图鉴 + 中文名)",
  );
} else {
  console.warn(
    "prepare-web-public-data: no species.json or species.sample.json; 启动后无法加载物种表",
  );
}
