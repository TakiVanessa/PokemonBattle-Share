import type { SpeciesId } from "engine-rpg/types.js";

/** 缓存版本：结构或解析策略变更时 bump，避免旧会话里全是英文/空值。 */
const CACHE_VER = "v2";
const cache = new Map<string, string | null>();

/**
 * 当 `species.json` 无 `name_zh` 时，从 PokeAPI 取简体中文/繁体中文名（会话内缓存）。
 * 说明：PokeAPI 没有单独的「中文接口」，同一 JSON 里 `names[]` 按 `language` 区分语种。
 */
export async function fetchSpeciesNameZh(id: SpeciesId): Promise<string | undefined> {
  const ck = `${CACHE_VER}:${id}`;
  if (cache.has(ck)) {
    const v = cache.get(ck);
    return v ?? undefined;
  }
  try {
    const r = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": "zh-Hans,zh-Hant;q=0.9,en;q=0.5",
      },
    });
    if (!r.ok) {
      cache.set(ck, null);
      return undefined;
    }
    const data = (await r.json()) as {
      names?: { name: string; language: { name: string } }[];
    };
    const zh = data.names?.find((n) => n.language.name === "zh-Hans");
    const zht = data.names?.find((n) => n.language.name === "zh-Hant");
    const anyZh = data.names?.find((n) => n.language.name.startsWith("zh-"));
    const name = zh?.name ?? zht?.name ?? anyZh?.name;
    if (name) {
      cache.set(ck, name);
      return name;
    }
    cache.set(ck, null);
    return undefined;
  } catch {
    cache.set(ck, null);
    return undefined;
  }
}
