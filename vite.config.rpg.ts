import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const repoDataRpg = path.join(__dirname, "data", "rpg");

/** 开发时把仓库根 `data/rpg/*` 挂到 `/data/rpg/*`，无需复制大 JSON。 */
function serveRepoDataRpgPlugin() {
  return {
    name: "serve-repo-data-rpg",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (!url.startsWith("/data/rpg/")) {
          next();
          return;
        }
        const rel = decodeURIComponent(url.slice("/data/rpg/".length));
        if (!rel || rel.includes("..") || path.isAbsolute(rel)) {
          next();
          return;
        }
        const file = path.join(repoDataRpg, rel);
        if (!file.startsWith(repoDataRpg)) {
          next();
          return;
        }
        fs.readFile(file, (err, data) => {
          if (err) {
            next();
            return;
          }
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(data);
        });
      });
    },
  };
}

export default defineConfig({
  root: path.join(__dirname, "web-rpg"),
  publicDir: "public",
  resolve: {
    alias: {
      "engine-rpg": path.resolve(__dirname, "engine-rpg"),
    },
  },
  plugins: [serveRepoDataRpgPlugin()],
  build: {
    outDir: path.join(__dirname, "dist-rpg"),
    emptyOutDir: true,
  },
});
