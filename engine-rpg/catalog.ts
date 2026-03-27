import { readFileSync } from "node:fs";

import { loadCatalogFromJson } from "./catalog-parse.js";
import type { Catalog } from "./types.js";

export { loadCatalogFromJson } from "./catalog-parse.js";

/** 从文件路径加载物种目录（Node 同步 IO；仅用于脚本/测试或打包时注入）。 */
export function loadCatalog(filePath: string): Catalog {
  const text = readFileSync(filePath, "utf8");
  return loadCatalogFromJson(text);
}
