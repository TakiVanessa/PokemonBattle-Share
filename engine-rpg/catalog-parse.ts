import type { Catalog, SpeciesCatalogFile, SpeciesId, SpeciesRecord } from "./types.js";

function assertSpeciesRecord(raw: unknown, index: number): SpeciesRecord {
  if (raw === null || typeof raw !== "object") {
    throw new Error(`species[${index}] must be an object`);
  }
  const o = raw as Record<string, unknown>;
  const id = o.id;
  const generation = o.generation;
  const stats = o.stats;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    throw new Error(`species[${index}].id must be a positive integer`);
  }
  if (typeof generation !== "number" || !Number.isInteger(generation) || generation < 1) {
    throw new Error(`species[${index}].generation must be a positive integer`);
  }
  if (stats === null || typeof stats !== "object") {
    throw new Error(`species[${index}].stats must be an object`);
  }
  const s = stats as Record<string, unknown>;
  const hp = s.hp;
  const spe = s.spe;
  if (typeof hp !== "number" || !Number.isFinite(hp) || hp < 0) {
    throw new Error(`species[${index}].stats.hp must be a non-negative finite number`);
  }
  if (typeof spe !== "number" || !Number.isFinite(spe) || spe < 0) {
    throw new Error(`species[${index}].stats.spe must be a non-negative finite number`);
  }
  const atk = s.atk;
  const def = s.def;
  const spa = s.spa;
  const spd = s.spd;
  for (const [key, val] of [
    ["atk", atk],
    ["def", def],
    ["spa", spa],
    ["spd", spd],
  ] as const) {
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      throw new Error(`species[${index}].stats.${key} must be a non-negative finite number`);
    }
  }
  const rec: SpeciesRecord = {
    id,
    generation,
    stats: {
      hp,
      atk: atk as number,
      def: def as number,
      spa: spa as number,
      spd: spd as number,
      spe,
    },
  };
  if (typeof o.name_key === "string") {
    rec.name_key = o.name_key;
  }
  if (typeof o.name_zh === "string") {
    rec.name_zh = o.name_zh;
  }
  if (o.types !== undefined) {
    if (!Array.isArray(o.types)) {
      throw new Error(`species[${index}].types must be an array`);
    }
    for (let ti = 0; ti < o.types.length; ti++) {
      const t = o.types[ti];
      if (typeof t !== "string" || t.length === 0) {
        throw new Error(`species[${index}].types[${ti}] must be a non-empty string`);
      }
    }
    rec.types = o.types as string[];
  }
  if (o.is_legendary !== undefined) {
    if (typeof o.is_legendary !== "boolean") {
      throw new Error(`species[${index}].is_legendary must be a boolean`);
    }
    rec.is_legendary = o.is_legendary;
  }
  if (o.is_mythical !== undefined) {
    if (typeof o.is_mythical !== "boolean") {
      throw new Error(`species[${index}].is_mythical must be a boolean`);
    }
    rec.is_mythical = o.is_mythical;
  }
  return rec;
}

function parseCatalogJson(text: string): SpeciesCatalogFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Invalid JSON: ${msg}`);
  }
  if (parsed === null || typeof parsed !== "object") {
    throw new Error("Root must be an object");
  }
  const root = parsed as Record<string, unknown>;
  const sv = root.schema_version;
  if (typeof sv !== "number" || !Number.isInteger(sv) || sv < 1) {
    throw new Error("schema_version must be a positive integer");
  }
  const speciesRaw = root.species;
  if (!Array.isArray(speciesRaw)) {
    throw new Error("species must be an array");
  }
  if (speciesRaw.length === 0) {
    throw new Error("species must be non-empty");
  }
  const species: SpeciesRecord[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < speciesRaw.length; i++) {
    const rec = assertSpeciesRecord(speciesRaw[i], i);
    if (seen.has(rec.id)) {
      throw new Error(`Duplicate species id: ${rec.id}`);
    }
    seen.add(rec.id);
    species.push(rec);
  }
  return { schema_version: sv, species };
}

function buildCatalog(data: SpeciesCatalogFile): Catalog {
  const byId = new Map<SpeciesId, SpeciesRecord>();
  for (const s of data.species) {
    byId.set(s.id, s);
  }
  return {
    get(id: SpeciesId): SpeciesRecord | undefined {
      return byId.get(id);
    },
    allIdsInGenerations(generations: readonly number[]): SpeciesId[] {
      const allow = new Set(generations);
      const out: SpeciesId[] = [];
      for (const s of data.species) {
        if (allow.has(s.generation)) {
          out.push(s.id);
        }
      }
      out.sort((a, b) => a - b);
      return out;
    },
  };
}

/** 从 JSON 文本构建目录（浏览器与 Node 共用，无文件 IO）。 */
export function loadCatalogFromJson(text: string): Catalog {
  const file = parseCatalogJson(text);
  return buildCatalog(file);
}
