import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, it, expect } from "vitest";

import { loadCatalog, loadCatalogFromJson } from "./catalog.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const samplePath = join(__dirname, "..", "data", "rpg", "species.sample.json");

describe("loadCatalogFromJson", () => {
  it("matches loadCatalog from file", () => {
    const text = readFileSync(samplePath, "utf8");
    const a = loadCatalogFromJson(text);
    const b = loadCatalog(samplePath);
    expect(a.allIdsInGenerations([1, 2, 3])).toEqual(b.allIdsInGenerations([1, 2, 3]));
  });
});

describe("loadCatalog", () => {
  it("loads JSON from path with at least one species", () => {
    const catalog = loadCatalog(samplePath);
    const ids123 = catalog.allIdsInGenerations([1, 2, 3]);
    expect(ids123.length).toBeGreaterThanOrEqual(1);
    expect(ids123.length).toBe(6);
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
    expect(catalog.allIdsInGenerations([1])).toEqual([1, 4, 7, 25, 151]);
    expect(catalog.allIdsInGenerations([3])).toEqual([252]);
    expect(catalog.allIdsInGenerations([1, 2, 3])).toEqual([1, 4, 7, 25, 151, 252]);
  });
});
