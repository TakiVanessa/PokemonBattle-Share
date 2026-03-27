import type { PlayerId } from "engine-rpg/battle.js";

/** 热座界面用中文称呼双方 */
export function playerDisplayName(id: PlayerId): string {
  return id === "P0" ? "玩家一" : "玩家二";
}
