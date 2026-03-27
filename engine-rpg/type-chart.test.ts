import { describe, expect, it } from "vitest";

import { typeEffectivenessMultiplier } from "./type-chart.js";

describe("typeEffectivenessMultiplier", () => {
  it("电打地面：无效", () => {
    expect(typeEffectivenessMultiplier("electric", ["ground"])).toBe(0);
  });

  it("地面打飞行：无效", () => {
    expect(typeEffectivenessMultiplier("ground", ["flying"])).toBe(0);
  });

  it("电打水：效果绝佳 2×", () => {
    expect(typeEffectivenessMultiplier("electric", ["water"])).toBe(2);
  });

  it("水打草：效果不好 0.5×", () => {
    expect(typeEffectivenessMultiplier("water", ["grass"])).toBe(0.5);
  });

  it("双属性相乘：水+地面 被电 0×（地面免疫电）", () => {
    expect(typeEffectivenessMultiplier("electric", ["water", "ground"])).toBe(0);
  });

  it("双属性相乘：水+龙 被冰 1×（0.5××2×）", () => {
    expect(typeEffectivenessMultiplier("ice", ["water", "dragon"])).toBe(1);
  });
});
