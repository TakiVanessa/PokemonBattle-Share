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
        const trySend = (relPath: string): boolean => {
          const file = path.join(repoDataRpg, relPath);
          if (!file.startsWith(repoDataRpg)) {
            return false;
          }
          try {
            const data = fs.readFileSync(file);
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(data);
            return true;
          } catch {
            return false;
          }
        };
        if (trySend(rel)) {
          return;
        }
        if (rel === "species.json" && trySend("species.sample.json")) {
          console.warn(
            "[serve-repo-data-rpg] data/rpg/species.json 缺失，已用 species.sample.json 代替（请运行 npm run sync:species）",
          );
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: path.join(__dirname, "web-rpg"),
  publicDir: "public",
  /** 固定 IPv4，避免本机 `localhost` 解析到 ::1 与 127.0.0.1 混用连错端口。端口仍以终端为准（占用时会顺延）。 */
  server: {
    host: "127.0.0.1",
  },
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
