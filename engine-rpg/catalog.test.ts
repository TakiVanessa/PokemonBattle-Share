import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, it, expect } from "vitest";

import { loadCatalog } from "./catalog.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const samplePath = join(__dirname, "..", "data", "rpg", "species.sample.json");

describe("loadCatalog", () => {
  it("loads JSON from path with at least one species", () => {
    const catalog = loadCatalog(samplePath);
    const ids123 = catalog.allIdsInGenerations([1, 2, 3]);
    expect(ids123.length).toBeGreaterThanOrEqual(1);
    expect(ids123.length).toBe(3);
  });

  it("get returns record by id", () => {
    const catalog = loadCatalog(samplePath);
    const bulbasaur = catalog.get(1);
    expect(bulbasaur).toBeDefined();
    expect(bulbasaur?.stats.hp).toBe(45);
    expect(bulbasaur?.stats.spe).toBe(45);
    expect(bulbasaur?.generation).toBe(1);
  });

  it("allIdsInGenerations filters by generation allowlist", () => {
    const catalog = loadCatalog(samplePath);
    expect(catalog.allIdsInGenerations([1])).toEqual([1, 25]);
    expect(catalog.allIdsInGenerations([3])).toEqual([252]);
    expect(catalog.allIdsInGenerations([1, 2, 3])).toEqual([1, 25, 252]);
  });
});
