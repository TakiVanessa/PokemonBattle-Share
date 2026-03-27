import type { SpeciesRecord } from "engine-rpg/types.js";

export type DraftRevealTier = "normal" | "mythical" | "legendary";

export function draftRevealTier(rec: SpeciesRecord | undefined): DraftRevealTier {
  if (!rec) return "normal";
  if (rec.is_mythical) return "mythical";
  if (rec.is_legendary) return "legendary";
  return "normal";
}

/** 每只展示后的等待：普通 5s；幻兽 8s；传说 10s。 */
export function revealDelayMs(tier: DraftRevealTier): number {
  switch (tier) {
    case "legendary":
      return 10_000;
    case "mythical":
      return 8000;
    default:
      return 5000;
  }
}
