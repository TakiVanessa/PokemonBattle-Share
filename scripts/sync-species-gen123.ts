/**
 * 从 PokeAPI 拉取第 1～3 世代全部 pokemon-species，合并为 `data/rpg/species.json`。
 *
 * 速率：每次 `fetch` 前至少间隔 {@link MIN_DELAY_MS} ms，避免对公共 API 造成过大压力。
 * 若需批量重跑，可自行调大间隔或改用本地缓存中间结果。
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { SpeciesCatalogFile, SpeciesRecord } from "../engine-rpg/types.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_FILE = join(ROOT, "data", "rpg", "species.json");
const BASE = "https://pokeapi.co/api/v2";

/** 两次请求之间的最小间隔（毫秒）。 */
const MIN_DELAY_MS = 150;

let lastFetchAt = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, MIN_DELAY_MS - (now - lastFetchAt));
  if (wait > 0) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, wait);
    });
  }
  lastFetchAt = Date.now();
}

async function fetchJson<T>(url: string): Promise<T> {
  await throttle();
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${url}`);
  }
  return (await res.json()) as T;
}

interface GenerationPayload {
  id: number;
  pokemon_species: { name: string; url: string }[];
}

interface PokemonSpeciesPayload {
  id: number;
  name: string;
  generation: { url: string };
  varieties: { is_default: boolean; pokemon: { url: string } }[];
  names: { name: string; language: { name: string } }[];
  is_legendary: boolean;
  is_mythical: boolean;
}

function chineseNameFromSpecies(sp: PokemonSpeciesPayload): string | undefined {
  const zh = sp.names?.find((n) => n.language.name === "zh-Hans");
  const zht = sp.names?.find((n) => n.language.name === "zh-Hant");
  return zh?.name ?? zht?.name;
}

interface PokemonPayload {
  id: number;
  stats: { base_stat: number; stat: { name: string } }[];
  types: { slot: number; type: { name: string } }[];
}

function generationNumberFromUrl(url: string): number {
  const m = /\/generation\/(\d+)\//.exec(url);
  if (!m) {
    throw new Error(`Cannot parse generation from URL: ${url}`);
  }
  return Number(m[1]);
}

function pokemonIdFromUrl(url: string): number {
  const m = /\/pokemon\/(\d+)\/?$/.exec(url);
  if (!m) {
    throw new Error(`Cannot parse pokemon id from URL: ${url}`);
  }
  return Number(m[1]);
}

function statsFromPokemon(p: PokemonPayload): SpeciesRecord["stats"] {
  const by = new Map(p.stats.map((s) => [s.stat.name, s.base_stat]));
  const need = (k: string): number => {
    const v = by.get(k);
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new Error(`Missing stat ${k} for pokemon ${p.id}`);
    }
    return v;
  };
  return {
    hp: need("hp"),
    atk: need("attack"),
    def: need("defense"),
    spa: need("special-attack"),
    spd: need("special-defense"),
    spe: need("speed"),
  };
}

async function main(): Promise<void> {
  const byId = new Map<number, SpeciesRecord>();

  for (const gen of [1, 2, 3] as const) {
    const g = await fetchJson<GenerationPayload>(`${BASE}/generation/${gen}`);
    const list = g.pokemon_species;
    console.error(`[sync] generation ${gen}: ${list.length} species`);
    for (let i = 0; i < list.length; i++) {
      const { url } = list[i]!;
      const sp = await fetchJson<PokemonSpeciesPayload>(url);
      const genNum = generationNumberFromUrl(sp.generation.url);
      if (genNum !== gen) {
        console.warn(`[sync] skip species ${sp.id}: generation ${genNum} !== ${gen}`);
        continue;
      }
      const def = sp.varieties.find((v) => v.is_default) ?? sp.varieties[0];
      if (!def) {
        throw new Error(`Species ${sp.id} has no varieties`);
      }
      const pokeId = pokemonIdFromUrl(def.pokemon.url);
      const pk = await fetchJson<PokemonPayload>(`${BASE}/pokemon/${pokeId}`);
      const stats = statsFromPokemon(pk);
      const nameZh = chineseNameFromSpecies(sp);
      const types = pk.types
        .slice()
        .sort((a, b) => a.slot - b.slot)
        .map((t) => t.type.name);
      byId.set(sp.id, {
        id: sp.id,
        name_key: sp.name,
        ...(nameZh !== undefined ? { name_zh: nameZh } : {}),
        generation: genNum,
        stats,
        types,
        is_legendary: sp.is_legendary,
        is_mythical: sp.is_mythical,
      });
      if ((i + 1) % 50 === 0) {
        console.error(`[sync] gen ${gen}: ${i + 1}/${list.length}`);
      }
    }
  }

  const species = [...byId.values()].sort((a, b) => a.id - b.id);
  const out: SpeciesCatalogFile = { schema_version: 1, species };
  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, `${JSON.stringify(out, null, 2)}\n`, "utf8");
  console.error(`[sync] wrote ${species.length} species -> ${OUT_FILE}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
