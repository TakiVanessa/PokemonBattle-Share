import type { SpeciesId } from "./types.js";

/** 伤害类别：与 PokeAPI `damage_class` 对齐（占位招式用属性粗分物/特）。 */
export type MoveDamageCategory = "physical" | "special" | "status";

/** PokeAPI 属性名（小写），用于配色与本系（STAB）判定。 */
export interface MovePlaceholder {
  power: number;
  name_zh: string;
  type: string;
  damage_category: MoveDamageCategory;
}

const ALL_TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
] as const;

/** 各属性代表招式（中文）。 */
const MOVE_NAME_ZH: Record<string, string> = {
  normal: "猛撞",
  fire: "火花",
  water: "水枪",
  electric: "电击",
  grass: "飞叶快刀",
  ice: "冰冻之风",
  fighting: "碎岩",
  poison: "溶解液",
  ground: "掷泥",
  flying: "空气利刃",
  psychic: "念力",
  bug: "虫咬",
  rock: "岩石封锁",
  ghost: "影子球",
  dragon: "龙息",
  dark: "咬住",
  steel: "金属爪",
  fairy: "魔法闪耀",
};

/**
 * 各属性代表招式的固定威力（参考常见招式基础威力，不随种族值浮动）。
 */
const MOVE_POWER_BY_TYPE: Record<string, number> = {
  normal: 40,
  fire: 40,
  water: 40,
  electric: 40,
  grass: 55,
  ice: 55,
  fighting: 40,
  poison: 40,
  ground: 20,
  flying: 60,
  psychic: 50,
  bug: 60,
  rock: 60,
  ghost: 80,
  dragon: 60,
  dark: 60,
  steel: 50,
  fairy: 80,
};

function powerForType(type: string): number {
  return MOVE_POWER_BY_TYPE[type] ?? 40;
}

/** 第四世代起按「招式」分物/特；占位数据无招式表时用属性近似（特攻向属性→特殊）。 */
function damageCategoryForType(type: string): MoveDamageCategory {
  const t = normalizeType(type);
  const special = new Set([
    "fire",
    "water",
    "electric",
    "grass",
    "ice",
    "psychic",
    "dragon",
    "dark",
    "fairy",
  ]);
  return special.has(t) ? "special" : "physical";
}

function normalizeType(t: string): string {
  const x = t.trim().toLowerCase();
  return ALL_TYPES.includes(x as (typeof ALL_TYPES)[number]) ? x : "normal";
}

function shuffleDeterministic<T>(arr: readonly T[], seed: SpeciesId): T[] {
  const a = arr.slice();
  let s = (seed * 2654435761) >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    const tmp = a[i]!;
    a[i] = a[j]!;
    a[j] = tmp;
  }
  return a;
}

/**
 * 为每只宝可梦生成四招：属性组合随物种 id 变化；至少一招为本系（STAB）。
 * 双属性时前两招分别为第一、第二本系。威力为固定表，不因种族值改变。
 */
export function buildPlaceholderMoves(
  speciesTypes: readonly string[],
  speciesId: SpeciesId,
): readonly [MovePlaceholder, MovePlaceholder, MovePlaceholder, MovePlaceholder] {
  const st = speciesTypes.length
    ? speciesTypes.map(normalizeType)
    : (["normal"] as string[]);
  const primary = st[0] ?? "normal";
  const secondary = st[1];

  const used = new Set<string>([primary]);
  if (secondary) used.add(secondary);

  const pool = ALL_TYPES.filter((t) => !used.has(t));
  const shuffled = shuffleDeterministic(pool, speciesId ^ (speciesId << 8));

  const fourTypes: string[] = [primary];
  if (secondary) {
    fourTypes.push(secondary);
    fourTypes.push(shuffled[0] ?? "normal");
    fourTypes.push(shuffled[1] ?? shuffled[2] ?? "dark");
  } else {
    fourTypes.push(shuffled[0] ?? "fire");
    fourTypes.push(shuffled[1] ?? "water");
    fourTypes.push(shuffled[2] ?? "electric");
  }

  if (fourTypes.length !== 4) {
    throw new Error("buildPlaceholderMoves: internal error, expected 4 types");
  }
  const moves = fourTypes.map((type) => ({
    type,
    name_zh: MOVE_NAME_ZH[type] ?? "撞击",
    power: powerForType(type),
    damage_category: damageCategoryForType(type),
  }));
  return [
    moves[0]!,
    moves[1]!,
    moves[2]!,
    moves[3]!,
  ] as readonly [MovePlaceholder, MovePlaceholder, MovePlaceholder, MovePlaceholder];
}
