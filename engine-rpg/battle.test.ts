import { describe, expect, it } from "vitest";

import {
  applyTurn,
  cloneBattleState,
  computeDamage,
  hasLiving,
  initBattle,
  K_DAMAGE,
  K_DEF,
  speedOrderFirst,
} from "./battle.js";
import { effectiveSpeed } from "./balance.js";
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

function sixOf(
  factory: (i: number) => { speciesId: number; stats: SpeciesStats; moves?: { power: number }[] },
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
      moves: [{ power: 200 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 200 + i,
      stats: stats({ hp: 10, spe: 10, def: 1 }),
      moves: [{ power: 200 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
      moves: [{ power: 200 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 300 + i,
      stats: stats({ hp: 200, spe: 200, def: 100 }),
      moves: [{ power: 200 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
      moves: [{ power: 40 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 50 + i,
      stats: { ...st, hp: 200, def: 1 },
      moves: [{ power: 500 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
      moves: [{ power: 40 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 500 + i,
      stats: stats({ hp: 100, spe: 60, def: 10 }),
      moves: [{ power: 120 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
      moves: [{ power: 40 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 500 + i,
      stats: stats({ hp: 100, spe: 60, def: 10 }),
      moves: [{ power: 120 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
      moves: [{ power: 500 }, { power: 40 }, { power: 40 }, { power: 40 }],
    }));
    const p1Team = sixOf((i) => ({
      speciesId: 800 + i,
      stats: stats({ hp: 1, spe: 10, def: 1 }),
      moves: [{ power: 40 }, { power: 40 }, { power: 40 }, { power: 40 }],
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
    s.p0.active!.moves[0]!.power = 999;
    expect(s.p0.bench[0]!.moves[0]!.power).toBe(40);
    expect(s.p1.active!.moves[0]!.power).toBe(40);
  });
});

describe("computeDamage", () => {
  it("uses max(1, floor(power*K_DAMAGE) - floor(def*K_DEF))", () => {
    expect(K_DAMAGE).toBe(0.5);
    expect(K_DEF).toBe(0.3);
    const power = 100;
    const def = 50;
    const raw = Math.floor(power * K_DAMAGE);
    const term = Math.floor(def * K_DEF);
    expect(computeDamage(power, { def })).toBe(Math.max(1, raw - term));
  });

  it("always deals at least 1", () => {
    expect(computeDamage(1, { def: 9999 })).toBe(1);
  });
});
