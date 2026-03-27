import type { SpeciesStats } from "./types.js";

/** 平衡系数；日后改数值时单测可固定期望值或只断言正整数与确定性。 */
export const K_HP = 1;
export const K_SPE = 1;

function toPositiveInt(n: number): number {
  const v = Math.floor(n);
  return Math.max(1, v);
}

export function effectiveHp(stats: Pick<SpeciesStats, "hp">): number {
  return toPositiveInt(stats.hp * K_HP);
}

export function effectiveSpeed(stats: Pick<SpeciesStats, "spe">): number {
  return toPositiveInt(stats.spe * K_SPE);
}
