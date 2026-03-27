import { buildPlaceholderMoves, type MovePlaceholder } from "engine-rpg/move-pool.js";
import type { SpeciesId } from "engine-rpg/types.js";

const POKEAPI = "https://pokeapi.co/api/v2";

interface PokemonPayload {
  moves: Array<{
    move: { name: string; url: string };
    version_group_details: Array<{
      level_learned_at: number | null;
      move_learn_method: { name: string };
    }>;
  }>;
}

interface MovePayload {
  name: string;
  power: number | null;
  type: { name: string };
  names: Array<{ name: string; language: { name: string } }>;
  damage_class: { name: string };
}

/** 缓存版本：招式结构变更时 bump，避免旧会话里缺 `damage_category`。 */
const MOVE_CACHE_VER = "v2";
const moveCache = new Map<string, MovePlaceholder>();

function shuffleDeterministic<T>(arr: readonly T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    const tmp = a[i]!;
    a[i] = a[j]!;
    a[j] = tmp;
  }
  return a;
}

function zhMoveName(m: MovePayload): string {
  const zh = m.names?.find((n) => n.language.name === "zh-Hans");
  const zht = m.names?.find((n) => n.language.name === "zh-Hant");
  const anyZh = m.names?.find((n) => n.language.name.startsWith("zh-"));
  return zh?.name ?? zht?.name ?? anyZh?.name ?? m.name;
}

async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url, {
    headers: {
      Accept: "application/json",
      "Accept-Language": "zh-Hans,zh-Hant;q=0.9,en;q=0.5",
    },
  });
  if (!r.ok) {
    throw new Error(`PokeAPI ${r.status}: ${url}`);
  }
  return (await r.json()) as T;
}

function damageCategoryFromApi(
  m: MovePayload,
): "physical" | "special" | "status" {
  const d = m.damage_class?.name;
  if (d === "special") return "special";
  if (d === "status") return "status";
  return "physical";
}

async function moveUrlToPlaceholder(url: string): Promise<MovePlaceholder> {
  const key = `${MOVE_CACHE_VER}:${url}`;
  const hit = moveCache.get(key);
  if (hit) return hit;
  const m = await fetchJson<MovePayload>(url);
  const cat = damageCategoryFromApi(m);
  const power =
    cat === "status"
      ? 0
      : m.power !== null && m.power > 0
        ? m.power
        : 40;
  const ph: MovePlaceholder = {
    name_zh: zhMoveName(m),
    type: (m.type?.name ?? "normal").toLowerCase(),
    power,
    damage_category: cat,
  };
  moveCache.set(key, ph);
  return ph;
}

/**
 * 升级且在等级 1～100 之间可学会的招式（去重 URL）。
 * 若无结果，放宽为 level-up 且 level_learned_at∈[0,100]（含进化等 0 级记录）。
 */
function extractLevelUpMoveUrls(
  payload: PokemonPayload,
  minLv: number,
  maxLv: number,
): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const entry of payload.moves) {
    const ok = entry.version_group_details.some(
      (vd) =>
        vd.move_learn_method.name === "level-up" &&
        vd.level_learned_at !== null &&
        vd.level_learned_at >= minLv &&
        vd.level_learned_at <= maxLv,
    );
    if (!ok) continue;
    const u = entry.move.url;
    if (seen.has(u)) continue;
    seen.add(u);
    urls.push(u);
  }
  return urls;
}

function padToFour(
  moves: MovePlaceholder[],
  speciesTypes: readonly string[],
  speciesId: SpeciesId,
): readonly [MovePlaceholder, MovePlaceholder, MovePlaceholder, MovePlaceholder] {
  const types = speciesTypes.length ? speciesTypes : (["normal"] as const);
  const pad = buildPlaceholderMoves(types, speciesId);
  const out = moves.slice(0, 4);
  let i = 0;
  while (out.length < 4) {
    out.push(pad[i % 4]!);
    i += 1;
  }
  return [out[0]!, out[1]!, out[2]!, out[3]!] as const;
}

/**
 * 从「1～100 级升级可学」招式池中随机 4 个（种子决定顺序）；不足则用占位补满。
 */
export async function fetchFourLevelUpMoves(
  speciesId: SpeciesId,
  seed: number,
  speciesTypes: readonly string[],
): Promise<readonly [MovePlaceholder, MovePlaceholder, MovePlaceholder, MovePlaceholder]> {
  const types = speciesTypes.length ? speciesTypes : (["normal"] as const);
  const fallback = () =>
    padToFour([], types, speciesId);

  try {
    const poke = await fetchJson<PokemonPayload>(`${POKEAPI}/pokemon/${speciesId}`);
    let urls = extractLevelUpMoveUrls(poke, 1, 100);
    if (urls.length === 0) {
      urls = extractLevelUpMoveUrls(poke, 0, 100);
    }
    if (urls.length === 0) {
      return fallback();
    }

    const shuffled = shuffleDeterministic(urls, seed);
    const out: MovePlaceholder[] = [];
    const seenName = new Set<string>();
    for (const u of shuffled) {
      if (out.length >= 4) break;
      const m = await moveUrlToPlaceholder(u);
      if (seenName.has(m.name_zh)) continue;
      seenName.add(m.name_zh);
      out.push(m);
    }

    return padToFour(out, types, speciesId);
  } catch {
    return fallback();
  }
}
