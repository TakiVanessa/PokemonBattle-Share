import { loadCatalogFromJson } from "engine-rpg/catalog-parse.js";
import type { Catalog } from "engine-rpg/types.js";

export async function fetchSpeciesCatalog(): Promise<Catalog> {
  const res = await fetch("/data/rpg/species.json", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`无法读取物种表（HTTP ${res.status}）`);
  }
  const text = await res.text();
  return loadCatalogFromJson(text);
}
