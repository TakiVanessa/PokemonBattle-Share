import {
  DEFAULT_BATTLE_LEVEL,
  effectiveHp,
  effectiveSpeed,
} from "./balance.js";
import {
  buildPlaceholderMoves,
  type MovePlaceholder,
} from "./move-pool.js";
import type { SpeciesId, SpeciesStats } from "./types.js";
import { typeEffectivenessMultiplier } from "./type-chart.js";

export type PlayerId = "P0" | "P1";

export type { MovePlaceholder };
export { buildPlaceholderMoves };

export interface BattlePokemon {
  instanceId: number;
  speciesId: SpeciesId;
  /** 一至两个属性（小写，与 PokeAPI 一致），用于属性相克。 */
  types: readonly string[];
  maxHp: number;
  currentHp: number;
  /** 用于出手顺序与防御项。 */
  stats: SpeciesStats;
  moves: readonly [MovePlaceholder, MovePlaceholder, MovePlaceholder, MovePlaceholder];
}

export interface Side {
  active: BattlePokemon | null;
  bench: BattlePokemon[];
}

export interface RpgBattleState {
  p0: Side;
  p1: Side;
  winner: PlayerId | null;
}

export type TurnInput = { p0MoveIndex: number; p1MoveIndex: number };

export type ApplyTurnResult =
  | { ok: true; state: RpgBattleState }
  | { ok: false; error: string };

let nextInstanceId = 1;

function cloneMon(m: BattlePokemon): BattlePokemon {
  return {
    ...m,
    types: [...m.types],
    stats: { ...m.stats },
    moves: [
      { ...m.moves[0]! },
      { ...m.moves[1]! },
      { ...m.moves[2]! },
      { ...m.moves[3]! },
    ] as BattlePokemon["moves"],
  };
}

function cloneSide(side: Side): Side {
  return {
    active: side.active ? cloneMon(side.active) : null,
    bench: side.bench.map(cloneMon),
  };
}

export function cloneBattleState(state: RpgBattleState): RpgBattleState {
  return {
    p0: cloneSide(state.p0),
    p1: cloneSide(state.p1),
    winner: state.winner,
  };
}

function buildMon(input: {
  speciesId: SpeciesId;
  stats: SpeciesStats;
  types?: readonly string[];
  moves?: readonly MovePlaceholder[];
}): BattlePokemon {
  const maxHp = effectiveHp(input.stats);
  const types = input.types?.length ? input.types : (["normal"] as const);
  const moves =
    input.moves && input.moves.length === 4
      ? ([
          { ...input.moves[0]! },
          { ...input.moves[1]! },
          { ...input.moves[2]! },
          { ...input.moves[3]! },
        ] as BattlePokemon["moves"])
      : buildPlaceholderMoves(types, input.speciesId);
  return {
    instanceId: nextInstanceId++,
    speciesId: input.speciesId,
    types: [...types],
    maxHp,
    currentHp: maxHp,
    stats: { ...input.stats },
    moves,
  };
}

/**
 * 双方各 6 只：首发出战，其余按 bench 顺序候场。
 */
export function initBattle(
  p0Team: readonly {
    speciesId: SpeciesId;
    stats: SpeciesStats;
    types?: readonly string[];
    moves?: readonly MovePlaceholder[];
  }[],
  p1Team: readonly {
    speciesId: SpeciesId;
    stats: SpeciesStats;
    types?: readonly string[];
    moves?: readonly MovePlaceholder[];
  }[],
): RpgBattleState {
  if (p0Team.length !== 6 || p1Team.length !== 6) {
    throw new Error("initBattle requires exactly 6 Pokémon per side");
  }
  const p0Mons = p0Team.map(buildMon);
  const p1Mons = p1Team.map(buildMon);
  return {
    p0: { active: p0Mons[0]!, bench: p0Mons.slice(1) },
    p1: { active: p1Mons[0]!, bench: p1Mons.slice(1) },
    winner: null,
  };
}

export function hasLiving(side: Side): boolean {
  if (side.active && side.active.currentHp > 0) return true;
  return side.bench.some((m) => m.currentHp > 0);
}

function resolveWinner(s: RpgBattleState): PlayerId | null {
  const p0Live = hasLiving(s.p0);
  const p1Live = hasLiving(s.p1);
  if (p0Live && p1Live) return null;
  if (p0Live && !p1Live) return "P0";
  if (!p0Live && p1Live) return "P1";
  return null;
}

/** 同速时 P0 先出手（确定性）。 */
export function speedOrderFirst(
  activeP0: BattlePokemon,
  activeP1: BattlePokemon,
): PlayerId {
  const s0 = effectiveSpeed(activeP0.stats);
  const s1 = effectiveSpeed(activeP1.stats);
  if (s0 > s1) return "P0";
  if (s1 > s0) return "P1";
  return "P0";
}

/**
 * 伤害（第三世代起能力值体系 + 属性相克倍率；无 STAB/随机数）：
 * 基础 = floor( floor( floor(2×L/5+2) × P × A / D ) / 50 ) + 2
 * - 物理：A=atk，D=def
 * - 特殊：A=spa，D=spd
 * - 变化类：0
 * 最终伤害 = max(1, floor(基础 × 属性倍率))；倍率为 0 时伤害为 0。
 * 属性表见 `type-chart.ts`（与主系列当前对战一致）。
 */
export function computeDamage(
  movePower: number,
  damageCategory: MovePlaceholder["damage_category"],
  attackerStats: SpeciesStats,
  defenderStats: SpeciesStats,
  level: number = DEFAULT_BATTLE_LEVEL,
  typeContext?: { moveType: string; defenderTypes: readonly string[] },
): number {
  if (damageCategory === "status" || movePower <= 0) {
    return 0;
  }
  const L = Math.max(1, Math.min(100, Math.floor(level)));
  const P = movePower;
  const mod = Math.floor((2 * L) / 5) + 2;
  let inner: number;
  if (damageCategory === "physical") {
    const A = attackerStats.atk;
    const D = Math.max(1, defenderStats.def);
    inner = Math.floor((mod * P * A) / D);
  } else {
    const A = attackerStats.spa;
    const D = Math.max(1, defenderStats.spd);
    inner = Math.floor((mod * P * A) / D);
  }
  const base = Math.max(1, Math.floor(inner / 50) + 2);
  const mult = typeContext
    ? typeEffectivenessMultiplier(typeContext.moveType, typeContext.defenderTypes)
    : 1;
  if (mult === 0) return 0;
  return Math.max(1, Math.floor(base * mult));
}

function promoteBench(side: Side): void {
  while (side.bench.length > 0) {
    const next = side.bench.shift()!;
    if (next.currentHp > 0) {
      side.active = next;
      return;
    }
  }
  side.active = null;
}

function applyDamageToActive(defender: Side, damage: number): void {
  const mon = defender.active;
  if (!mon || mon.currentHp <= 0) return;
  mon.currentHp = Math.max(0, mon.currentHp - damage);
  if (mon.currentHp <= 0) {
    defender.active = null;
    promoteBench(defender);
  }
}

function tryAttack(
  attacker: Side,
  defender: Side,
  moveIndex: number,
  attackerStartId: number,
): void {
  if (attacker.active?.instanceId !== attackerStartId) return;
  if (!attacker.active || attacker.active.currentHp <= 0) return;
  if (!defender.active || defender.active.currentHp <= 0) return;
  const move = attacker.active.moves[moveIndex];
  if (!move) return;
  const dmg = computeDamage(
    move.power,
    move.damage_category,
    attacker.active.stats,
    defender.active.stats,
    DEFAULT_BATTLE_LEVEL,
    { moveType: move.type, defenderTypes: defender.active.types },
  );
  applyDamageToActive(defender, dmg);
}

/**
 * 双方各选一招；按场上 active 的 effectiveSpeed 决定先后（同速 P0 先）。
 * 若较快方击倒较慢方，较慢方本回合不再出手（候场首只上场后不补本回合出手）。
 */
export function applyTurn(
  state: RpgBattleState,
  input: TurnInput,
): ApplyTurnResult {
  if (state.winner !== null) {
    return { ok: false, error: "battle already ended" };
  }
  const { p0MoveIndex, p1MoveIndex } = input;
  if (
    p0MoveIndex < 0 ||
    p0MoveIndex > 3 ||
    p1MoveIndex < 0 ||
    p1MoveIndex > 3
  ) {
    return { ok: false, error: "move index must be 0..3" };
  }
  const next = cloneBattleState(state);
  const a0 = next.p0.active;
  const a1 = next.p1.active;
  if (!a0 || !a1) {
    return { ok: false, error: "both sides need an active Pokémon" };
  }
  const startP0Id = a0.instanceId;
  const startP1Id = a1.instanceId;

  const first = speedOrderFirst(a0, a1);
  const order: PlayerId[] = first === "P0" ? ["P0", "P1"] : ["P1", "P0"];

  for (const actor of order) {
    const winnerNow = resolveWinner(next);
    if (winnerNow !== null) {
      next.winner = winnerNow;
      return { ok: true, state: next };
    }
    if (actor === "P0") {
      tryAttack(next.p0, next.p1, p0MoveIndex, startP0Id);
    } else {
      tryAttack(next.p1, next.p0, p1MoveIndex, startP1Id);
    }
  }

  const w = resolveWinner(next);
  next.winner = w;
  return { ok: true, state: next };
}

/** `applyTurn` 的别名（与计划用语一致）。 */
export const step = applyTurn;
