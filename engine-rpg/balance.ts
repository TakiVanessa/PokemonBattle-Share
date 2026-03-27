import type { SpeciesStats } from "./types.js";

/** 平衡系数；日后改数值时单测可固定期望值或只断言正整数与确定性。 */
export const K_HP = 1;
export const K_SPE = 1;

/**
 * 对战用等级（第三世代起能力公式，IV=0、EV=0）。
 * HP 与六项能力均按该等级从「种族值」换算，不再把种族 HP 直接当最终 HP。
 */
export const DEFAULT_BATTLE_LEVEL = 50;

function toPositiveInt(n: number): number {
  const v = Math.floor(n);
  return Math.max(1, v);
}

/**
 * 从种族值与等级计算实际能力（Gen III+，无努力/个体修正时 IV=0、EV=0）。
 * @see https://pokeapi.co/docs/v2#pokemonstats
 */
export function statsAtLevel(base: SpeciesStats, level: number): SpeciesStats {
  const iv = 0;
  const evFloor = 0;
  const L = Math.max(1, Math.min(100, Math.floor(level)));
  const hp = Math.max(
    1,
    Math.floor(((2 * base.hp + iv + Math.floor(evFloor / 4)) * L) / 100) + L + 10,
  );
  const other = (b: number) =>
    Math.max(
      1,
      Math.floor(((2 * b + iv + Math.floor(evFloor / 4)) * L) / 100) + 5,
    );
  return {
    hp,
    atk: other(base.atk),
    def: other(base.def),
    spa: other(base.spa),
    spd: other(base.spd),
    spe: other(base.spe),
  };
}

export function effectiveHp(stats: Pick<SpeciesStats, "hp">): number {
  return toPositiveInt(stats.hp * K_HP);
}

export function effectiveSpeed(stats: Pick<SpeciesStats, "spe">): number {
  return toPositiveInt(stats.spe * K_SPE);
}
