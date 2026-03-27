import { describe, expect, it } from "vitest";

import { effectiveHp, effectiveSpeed, statsAtLevel } from "./balance.js";
import type { SpeciesStats } from "./types.js";

describe("effectiveHp / effectiveSpeed", () => {
  it("returns positive integers for typical stats", () => {
    const s: SpeciesStats = {
      hp: 45,
      atk: 49,
      def: 49,
      spa: 65,
      spd: 65,
      spe: 45,
    };
    expect(Number.isInteger(effectiveHp(s))).toBe(true);
    expect(effectiveHp(s)).toBeGreaterThan(0);
    expect(Number.isInteger(effectiveSpeed(s))).toBe(true);
    expect(effectiveSpeed(s)).toBeGreaterThan(0);
  });

  it("is deterministic for the same inputs", () => {
    const s: SpeciesStats = {
      hp: 100,
      atk: 1,
      def: 1,
      spa: 1,
      spd: 1,
      spe: 80,
    };
    expect(effectiveHp(s)).toBe(effectiveHp(s));
    expect(effectiveSpeed(s)).toBe(effectiveSpeed(s));
  });

  it("still yields at least 1 when base hp or spe is 0", () => {
    const zeroHp: SpeciesStats = {
      hp: 0,
      atk: 1,
      def: 1,
      spa: 1,
      spd: 1,
      spe: 10,
    };
    const zeroSpe: SpeciesStats = {
      hp: 10,
      atk: 1,
      def: 1,
      spa: 1,
      spd: 1,
      spe: 0,
    };
    expect(effectiveHp(zeroHp)).toBeGreaterThanOrEqual(1);
    expect(effectiveSpeed(zeroSpe)).toBeGreaterThanOrEqual(1);
  });
});

describe("statsAtLevel", () => {
  it("uses Gen III formula at L50 with IV=0 EV=0 (Geodude-like HP)", () => {
    const base: SpeciesStats = {
      hp: 40,
      atk: 80,
      def: 100,
      spa: 30,
      spd: 30,
      spe: 20,
    };
    const s = statsAtLevel(base, 50);
    expect(s.hp).toBe(100);
  });
});
