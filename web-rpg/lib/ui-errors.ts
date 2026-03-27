/** 将引擎英文错误转为界面中文（用户可见） */
export function translateEngineError(msg: string): string {
  const map: Record<string, string> = {
    "battle already ended": "对局已结束",
    "move index must be 0..3": "招式编号无效",
    "both sides need an active Pokémon": "双方都需要在场宝可梦",
  };
  if (msg in map) return map[msg]!;
  if (msg.includes("draftSix needs")) {
    return "卡池中可用宝可梦不足 6 只，请检查物种数据或运行 npm run sync:species。";
  }
  return msg;
}
