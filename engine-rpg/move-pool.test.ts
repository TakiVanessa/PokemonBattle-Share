import { describe, expect, it } from "vitest";

import { buildPlaceholderMoves } from "./move-pool.js";

describe("buildPlaceholderMoves", () => {
  it("includes at least one STAB for mono-type", () => {
    const moves = buildPlaceholderMoves(["electric"], 25);
    const types = moves.map((m) => m.type);
    expect(types.includes("electric")).toBe(true);
  });

  it("dual-type: first two slots match primary and secondary", () => {
    const moves = buildPlaceholderMoves(["grass", "poison"], 1);
    expect(moves[0]!.type).toBe("grass");
    expect(moves[1]!.type).toBe("poison");
  });

  it("varies move types by species id (same typing)", () => {
    const a = buildPlaceholderMoves(["water"], 7);
    const b = buildPlaceholderMoves(["water"], 99);
    expect(a.map((m) => m.type)).not.toEqual(b.map((m) => m.type));
  });

  it("uses fixed reference power per type (not tied to stats)", () => {
    const low = buildPlaceholderMoves(["electric"], 1);
    const high = buildPlaceholderMoves(["electric"], 9999);
    expect(low[0]!.power).toBe(high[0]!.power);
    expect(low[0]!.power).toBe(40);
  });
});
