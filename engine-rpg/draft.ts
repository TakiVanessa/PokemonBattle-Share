import { mulberry32 } from "./rng.js";
import type { Catalog, SpeciesId } from "./types.js";

const DEFAULT_GENERATIONS: readonly number[] = [1, 2, 3];

export type DraftSixResult =
  | { ok: true; value: SpeciesId[] }
  | { ok: false; error: string };

function shuffleFisherYates(ids: SpeciesId[], rng: () => number): void {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = ids[i]!;
    ids[i] = ids[j]!;
    ids[j] = tmp;
  }
}

export function draftSix(params: {
  seed: number;
  catalog: Catalog;
  generations?: readonly number[];
}): DraftSixResult {
  const generations = params.generations ?? DEFAULT_GENERATIONS;
  const pool = params.catalog.allIdsInGenerations(generations);
  if (pool.length < 6) {
    return {
      ok: false,
      error: `draftSix needs at least 6 species in pool for generations [${generations.join(", ")}]; got ${pool.length}`,
    };
  }
  const rng = mulberry32(params.seed);
  const copy = pool.slice();
  shuffleFisherYates(copy, rng);
  return { ok: true, value: copy.slice(0, 6) };
}
