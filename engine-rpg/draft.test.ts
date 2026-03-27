import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { draftSix } from "./draft.js";
import { loadCatalog } from "./catalog.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const speciesJsonPath = join(__dirname, "..", "data", "rpg", "species.json");
const speciesSamplePath = join(__dirname, "..", "data", "rpg", "species.sample.json");
const speciesTinyPath = join(__dirname, "..", "data", "rpg", "species.tiny.json");

describe("draftSix", () => {
  it("draws 6 unique ids from large pool, all in generation filter pool", () => {
    const catalog = loadCatalog(speciesJsonPath);
    const pool = catalog.allIdsInGenerations([1, 2, 3]);
    const seed = 42_4242;
    const result = draftSix({ seed, catalog });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value).toHaveLength(6);
    const set = new Set(result.value);
    expect(set.size).toBe(6);
    const poolSet = new Set(pool);
    for (const id of result.value) {
      expect(poolSet.has(id)).toBe(true);
    }
  });

  it("returns Err when pool has fewer than 6 species (tiny catalog)", () => {
    const catalog = loadCatalog(speciesTinyPath);
    const result = draftSix({ seed: 1, catalog });
    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.error).toMatch(/at least 6 species/);
    expect(result.error).toMatch(/got 3/);
  });

  it("is deterministic for the same seed and catalog", () => {
    const catalog = loadCatalog(speciesJsonPath);
    const a = draftSix({ seed: 99_991, catalog });
    const b = draftSix({ seed: 99_991, catalog });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) {
      return;
    }
    expect(a.value).toEqual(b.value);
  });
});
