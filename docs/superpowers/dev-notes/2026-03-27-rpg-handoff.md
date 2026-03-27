# 2026-03-27 RPG 热座分支关键信息（交接）

## 分支与验证

- 工作分支：`feature/rpg-battle`（worktree：`.worktrees/rpg-battle/`）
- 远程：`origin` → `PokemonBattle-Share`
- 常用校验：`npm run verify:rpg`（`test:rpg` + `tsc` + `build:rpg`）

## 引擎

- **伤害**：Gen3 风格基础公式 + **`type-chart.ts`** 属性相克（与 Smogon Showdown `damageTaken` 一致）；双属性倍率相乘；`BattlePokemon.types` 参与计算。
- **招式**：`damage_category`（物/特/变化）；PokeAPI learnset 映射 `damage_class`。
- **神兽 / 幻兽**：数据来自 `species.json` 的 `is_legendary` / `is_mythical`（同步自 PokeAPI）。

## Web UI

- **对战**：上方卡片区顺序为 **玩家一 | 对阵 | 玩家二**，与下方招式列一致（已去掉仅靠 `flex-order` 造成的错位）。
- **传说 / 幻兽**：抽卡与对战场均有档位样式；`draftRevealTier`：**幻兽优先于传说**。
- **抽卡停留**：`revealDelayMs` = **5000 / 8000 / 10000 ms**（普通 / 幻兽 / 传说）。
- **预加载**：已撤销（`Image()` 预加载曾阻塞首张展示，表现为点击无反应）；大图不设 `loading="eager"` / `fetchpriority="high"`，避免与默认加载策略混淆。

## 数据

- 全量图鉴：`npm run sync:species` 生成 `data/rpg/species.json`（默认 **gitignore**，仓库内用 `species.sample.json` 等小样）。
