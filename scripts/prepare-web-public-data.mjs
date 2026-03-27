import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, "data", "rpg", "species.json");
const destDir = path.join(root, "web-rpg", "public", "data", "rpg");
const dest = path.join(destDir, "species.json");

fs.mkdirSync(destDir, { recursive: true });
if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  console.log("prepare-web-public-data: copied species.json for build");
} else {
  console.warn(
    "prepare-web-public-data: data/rpg/species.json missing (run npm run sync:species); S0 will show error until present",
  );
}
