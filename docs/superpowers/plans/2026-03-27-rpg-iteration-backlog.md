# RPG 线迭代 backlog（备忘）

**日期**：2026-03-27  
**关联计划**：[2026-03-27-rpg-battle-engine-and-ui.md](./2026-03-27-rpg-battle-engine-and-ui.md)  
**效果管线**：[2026-03-27-rpg-battle-effects-pipeline-design.md](../specs/2026-03-27-rpg-battle-effects-pipeline-design.md)

以下为 **刻意未纳入** 当前 MVP 闭环、可按优先级拆任务项的内容；与 PTCG 向 `engine/` 无关项已单独列出。

---

## 表现与节奏

- 开局六格 **翻牌 / 开包式** 动画与稀有度停顿  
- 对战 **动画、音效**  
- 技能名与形象：**PokeAPI 同步扩展** + IP 分层（见 presentation-and-ip spec）

## 规则与引擎（RPG 向）

- **异常状态 / 能力阶段 / 回复**：见效果管线文档分阶段 **E1–E4**  
- **手动换人、道具、场地**、极巨化 / Mega  
- **世代与卡池**：`generation_allowlist` 扩至 4+ 世代  
- **同速**、**双灭** 等边界规则产品拍板后写入 `ruleset_version`

## 数据与工具

- `moves` 全量缓存、物种可学招式 → **四招选取策略**调权  
- CI 中 `sync:species` 或提交精简快照的策略  

## 联机与平台（远期）

- 同步对战、反作弊 — 见 [future-online-multiplatform](../specs/2026-03-25-future-online-multiplatform.md)

---

**文档结束**
