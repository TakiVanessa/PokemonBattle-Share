import { describe, expect, it } from "vitest";

import {
  applyTurn,
  cloneBattleState,
  computeDamage,
  hasLiving,
  initBattle,
  speedOrderFirst,
} from "./battle.js";
import { DEFAULT_BATTLE_LEVEL, effectiveSpeed } from "./balance.js";
import type { SpeciesStats } from "./types.js";

function stats(partial: Partial<SpeciesStats> & Pick<SpeciesStats, "hp" | "spe">): SpeciesStats {
  return {
    atk: 50,
    def: 50,
    spa: 50,
    spd: 50,
    ...partial,
  };
}

/** 测试用招式（需带中文名、属性与伤害分类）。 */
function M(
  power: number,
  type = "normal",
  damage_category: "physical" | "special" | "status" = "physical",
) {
  return { power, name_zh: "测试招式", type, damage_category };
}

function sixOf(
  factory: (i: number) => {
    speciesId: number;
    stats: SpeciesStats;
    moves?: {
      power: number;
      name_zh: string;
      type?: string;
      damage_category?: "physical" | "special" | "status";
    }[];
  },
) {
  return Array.from({ length: 6 }, (_, i) => factory(i));
}

describe("applyTurn / speed order / validation", () => {
  it("rejects invalid move indices", () => {
    const s = initBattle(
      sixOf((i) => ({
        speciesId: 1 + i,
        stats: stats({ hp: 40, spe: 50 }),
      })),
      sixOf((i) => ({
        speciesId: 100 + i,
        stats: stats({ hp: 40, spe: 50 }),
      })),
    );
    expect(applyTurn(s, { p0MoveIndex: -1, p1MoveIndex: 0 }).ok).toBe(false);
    expect(applyTurn(s, { p0MoveIndex: 0, p1MoveIndex: 4 }).ok).toBe(false);
  });

  it("requires both actives when battle is ongoing", () => {
    const bad = cloneBattleState(
      initBattle(
        sixOf((i) => ({ speciesId: 1 + i, stats: stats({ hp: 40, spe: 50 }) })),
        sixOf((i) => ({ speciesId: 100 + i, stats: stats({ hp: 40, spe: 50 }) })),
      ),
    );
    bad.p1.active = null;
    expect(applyTurn(bad, { p0MoveIndex: 0, p1MoveIndex: 0 }).ok).toBe(false);
  });

  it("orders actions by effectiveSpeed; faster side OHKO prevents slower counter", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 1 + i,
      stats: stats({ hp: i === 0 ? 10 : 200, spe: 200, def: 100 }),
      moves: [M(200), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 200 + i,
      stats: stats({ hp: 10, spe: 10, def: 1 }),
      moves: [M(200), M(40), M(40), M(40)],
    }));
    expect(effectiveSpeed(p0Team[0]!.stats)).toBeGreaterThan(
      effectiveSpeed(p1Team[0]!.stats),
    );
    const s0 = initBattle(p0Team, p1Team);
    const r = applyTurn(s0, { p0MoveIndex: 0, p1MoveIndex: 0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.p0.active?.currentHp).toBe(r.state.p0.active?.maxHp);
    expect(r.state.p1.active?.speciesId).toBe(201);
  });

  it("when P1 is faster, P1 strikes first and can OHKO before P0 moves", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 1 + i,
      stats: stats({ hp: 10, spe: 5, def: 1 }),
      moves: [M(200), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 300 + i,
      stats: stats({ hp: 200, spe: 200, def: 100 }),
      moves: [M(200), M(40), M(40), M(40)],
    }));
    const s0 = initBattle(p0Team, p1Team);
    const r = applyTurn(s0, { p0MoveIndex: 0, p1MoveIndex: 0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.p1.active?.currentHp).toBe(r.state.p1.active?.maxHp);
    expect(r.state.p0.active?.speciesId).toBe(2);
  });

  it("speed tie: P0 acts first (deterministic)", () => {
    const st = stats({ hp: 100, spe: 70 });
    const p0Team = sixOf((i) => ({
      speciesId: 1 + i,
      stats: i === 0 ? { ...st, hp: 10 } : { ...st },
      moves: [M(40), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 50 + i,
      stats: { ...st, hp: 200, def: 50 },
      moves: [M(500), M(40), M(40), M(40)],
    }));
    const s0 = initBattle(p0Team, p1Team);
    expect(effectiveSpeed(s0.p0.active!.stats)).toBe(effectiveSpeed(s0.p1.active!.stats));
    expect(speedOrderFirst(s0.p0.active!, s0.p1.active!)).toBe("P0");
    const r = applyTurn(s0, { p0MoveIndex: 0, p1MoveIndex: 0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.p1.active!.currentHp).toBeLessThan(r.state.p1.active!.maxHp);
    expect(r.state.p0.active?.speciesId).toBe(2);
  });
});

describe("KO queue", () => {
  it("skips bench Pokémon that are already at 0 HP when promoting", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 10 + i,
      stats: stats({ hp: i === 0 ? 1 : 80, spe: 50, def: 30 }),
      moves: [M(40), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 500 + i,
      stats: stats({ hp: 100, spe: 60, def: 10 }),
      moves: [M(120), M(40), M(40), M(40)],
    }));
    const s0 = initBattle(p0Team, p1Team);
    s0.p0.bench[0]!.currentHp = 0;
    const r = applyTurn(s0, { p0MoveIndex: 0, p1MoveIndex: 0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.p0.active?.speciesId).toBe(12);
  });

  it("when active faints, promotes the front of bench", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 10 + i,
      stats: stats({ hp: i === 0 ? 1 : 80, spe: 50, def: 30 }),
      moves: [M(40), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 500 + i,
      stats: stats({ hp: 100, spe: 60, def: 10 }),
      moves: [M(120), M(40), M(40), M(40)],
    }));
    const s0 = initBattle(p0Team, p1Team);
    expect(s0.p0.active?.speciesId).toBe(10);
    const r = applyTurn(s0, { p0MoveIndex: 0, p1MoveIndex: 0 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.p0.active?.speciesId).toBe(11);
    expect(hasLiving(r.state.p0)).toBe(true);
  });
});

describe("winner", () => {
  it("when a side has no living Pokémon, the other wins", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 1 + i,
      stats: stats({ hp: 1, spe: 100, def: 1 }),
      moves: [M(500), M(40), M(40), M(40)],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 800 + i,
      stats: stats({ hp: 1, spe: 10, def: 1 }),
      moves: [M(40), M(40), M(40), M(40)],
    }));
    let s = initBattle(p0Team, p1Team);
    for (let n = 0; n < 20 && s.winner === null; n++) {
      const tr = applyTurn(s, { p0MoveIndex: 0, p1MoveIndex: 0 });
      expect(tr.ok).toBe(true);
      if (!tr.ok) break;
      s = tr.state;
    }
    expect(s.winner).toBe("P0");
    expect(hasLiving(s.p1)).toBe(false);
  });
});

describe("default moves isolation", () => {
  it("does not share move objects between Pokémon using built-in defaults", () => {
    const p0Team = sixOf((i) => ({
      speciesId: 1 + i,
      stats: stats({ hp: 40, spe: 50 }),
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 100 + i,
      stats: stats({ hp: 40, spe: 50 }),
    }));
    const s = initBattle(p0Team, p1Team);
    const benchP0 = s.p0.bench[0]!.moves[0]!.power;
    const p1p0 = s.p1.active!.moves[0]!.power;
    s.p0.active!.moves[0]!.power = 999;
    expect(s.p0.bench[0]!.moves[0]!.power).toBe(benchP0);
    expect(s.p1.active!.moves[0]!.power).toBe(p1p0);
  });
});

describe("computeDamage", () => {
  it("matches Gen-III-style formula at DEFAULT_BATTLE_LEVEL (physical)", () => {
    const atkS = stats({ hp: 40, spe: 50, atk: 100 });
    const defS = stats({ hp: 40, spe: 50, def: 50 });
    const L = DEFAULT_BATTLE_LEVEL;
    const mod = Math.floor((2 * L) / 5) + 2;
    const inner = Math.floor((mod * 100 * atkS.atk) / defS.def);
    const expected = Math.max(1, Math.floor(inner / 50) + 2);
    expect(computeDamage(100, "physical", atkS, defS, L)).toBe(expected);
    expect(expected).toBe(90);
  });

  it("uses special stats for special moves", () => {
    const atkS = stats({ hp: 40, spe: 50, spa: 80 });
    const defS = stats({ hp: 40, spe: 50, spd: 40 });
    const L = DEFAULT_BATTLE_LEVEL;
    const mod = Math.floor((2 * L) / 5) + 2;
    const inner = Math.floor((mod * 60 * atkS.spa) / defS.spd);
    const expected = Math.max(1, Math.floor(inner / 50) + 2);
    expect(computeDamage(60, "special", atkS, defS, L)).toBe(expected);
  });

  it("returns 0 for status or non-positive power", () => {
    const s = stats({ hp: 40, spe: 50 });
    expect(computeDamage(0, "physical", s, s)).toBe(0);
    expect(computeDamage(60, "status", s, s)).toBe(0);
  });
});
