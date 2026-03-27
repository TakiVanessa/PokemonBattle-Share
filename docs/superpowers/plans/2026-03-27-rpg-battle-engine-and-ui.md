# RPG 向热座对战（1～3 世代 · PokeAPI 缓存 · 四屏 UI）实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use @superpowers:subagent-driven-development (recommended) or @superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付可玩的 **RPG 向** 热座原型：物种池仅限 **第 1～3 世代**；开局双方各 **无重复** 抽满 **6 只**；对战 **1v1**，按 **速度（`spe` 经平衡层）** 决定出手；四技能；击倒后按 **出战队列** 换下一只；前端按 [UI 线框](../specs/2026-03-27-rpg-battle-ui-wireframes.md) 实现 **S0–S3**。

**Architecture:** 与既有 **PTCG 向 `engine/`** 分离，新建 **`engine-rpg/`**（纯逻辑 + Vitest）。PokeAPI 经 **`scripts/` 同步脚本** 写入 **`data/rpg/`** 只读缓存（JSON 或 SQLite，二选一在 Task 2 锁定）；**运行时浏览器不直连 PokeAPI**。前端新建 **`web-rpg/`**（Vite + TS），仅消费 `engine-rpg` 与静态缓存；表现层遵守 [presentation-and-ip](../specs/2026-03-25-presentation-and-ip.md)。

**Tech Stack:** Node.js LTS、`npm` 或 `pnpm`、TypeScript 5.x、Vitest、`vite`；同步脚本可用 `node --experimental-strip-types` 或 `tsx`（在 Task 2 写明）。UI 实现前复核 @`.cursor/skills/pokemon-rpg-ui-ux-proxy`（线框已就绪）。

**Spec 依据:** [2026-03-27-rpg-battle-deck-pokeapi-design.md](../specs/2026-03-27-rpg-battle-deck-pokeapi-design.md)（R1–R3）、[2026-03-27-rpg-battle-ui-wireframes.md](../specs/2026-03-27-rpg-battle-ui-wireframes.md)。

---

## 文件结构（拟创建 / 修改）

| 路径 | 职责 |
|------|------|
| `package.json`（根） | workspace 或 `workspaces`：`engine-rpg`、`web-rpg`；脚本 `test`、`dev:rpg`、`build:rpg`、`sync:species` |
| `tsconfig.json` / `tsconfig.rpg.json` | 严格模式；`engine-rpg` 与 `web-rpg` 可分包 |
| `vitest.config.rpg.ts` | 仅跑 `engine-rpg/**/*.test.ts` |
| `engine-rpg/types.ts` | `SpeciesId`、`PlayerId`、`BattlePhase`、`RpgState` |
| `engine-rpg/catalog.ts` | 内存只读物种目录接口（由 JSON 加载） |
| `engine-rpg/balance.ts` | `effectiveHp`、`effectiveSpeed`（`ruleset_version` 占位） |
| `engine-rpg/draft.ts` | 从目录无放回抽 6 物种 id（失败：池不足） |
| `engine-rpg/battle.ts` | 回合、先手比较、选招、伤害、击倒、队列推进 |
| `engine-rpg/index.ts` | 对外导出 |
| `scripts/sync-species-gen123.ts` | 拉取 PokeAPI `pokemon-species` / `pokemon`（仅 gen 1–3），写 `data/rpg/species.json`（或 SQLite） |
| `data/rpg/species.json`（生成物） | 缓存；大文件可 `.gitignore`，CI 或本地生成；或提交精简快照 |
| `web-rpg/` | `index.html`、`main.ts`、S0–S3 路由或单页状态机、`style.css` |
| `vite.config.rpg.ts` | `root: web-rpg`，resolve `engine-rpg` |

**不修改**（除非显式重构任务）：既有 `engine/`（PTCG MVP）、`web/`（旧热座）。

---

### Task 1: 仓库脚手架 — `engine-rpg` + Vitest

**Files:**
- Create: `package.json`（根若尚无 workspace 则扩展；或子包 `engine-rpg/package.json`）
- Create: `tsconfig.rpg.json`、`vitest.config.rpg.ts`
- Create: `engine-rpg/placeholder.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
// engine-rpg/placeholder.test.ts
import { describe, it, expect } from 'vitest';

describe('engine-rpg toolchain', () => {
  it('runs', () => {
    expect(1).toBe(1);
  });
});
```

- [ ] **Step 2: 运行确认**

Run: `npm exec vitest run --config vitest.config.rpg.ts`  
Expected: 1 passed

- [ ] **Step 3: Commit**

```bash
git add package.json tsconfig.rpg.json vitest.config.rpg.ts engine-rpg/placeholder.test.ts
git commit -m "chore: scaffold engine-rpg + vitest"
```

---

### Task 2: 物种目录类型 + 本地 JSON 加载（无网络）

**Files:**
- Create: `engine-rpg/types.ts`
- Create: `engine-rpg/catalog.ts`
- Create: `data/rpg/species.sample.json`（**手写的 2～3 条**最小样本，含 `id`、`generation`、`stats.spe`、`stats.hp`）
- Test: `engine-rpg/catalog.test.ts`

- [ ] **Step 1: 写失败测试** — `loadCatalog` 从路径读 JSON，物种数 ≥ 1

- [ ] **Step 2: 实现** — `Catalog` 接口：`get(id)`、`allIdsInGenerations([1,2,3])`

- [ ] **Step 3: 测试通过**

Run: `npm exec vitest run engine-rpg/catalog.test.ts --config vitest.config.rpg.ts`  
Expected: PASS

- [ ] **Step 4: Commit** — `feat(engine-rpg): catalog loader`

---

### Task 3: PokeAPI 同步脚本（仅 1～3 世代）

**Files:**
- Create: `scripts/sync-species-gen123.ts`
- Modify: `package.json` — `"sync:species": "tsx scripts/sync-species-gen123.ts"`（或 `node`）
- Create: `data/rpg/.gitkeep`（若生成物不提交）

- [ ] **Step 1: 脚本逻辑** — 遍历 `generation` ∈ {1,2,3} 的物种列表（PokeAPI `pokemon-species` 分页或按 id 范围，**遵守速率**：`fetch` 间隔或批量上限文档化）

- [ ] **Step 2: 输出** — 合并为 `data/rpg/species.json`（与 `catalog.ts` 预期 schema 一致）

- [ ] **Step 3: 本地运行**（需网络）  
Run: `npm run sync:species`  
Expected: 文件生成且无运行时 TS 错误

- [ ] **Step 4: Commit** — `feat(data): sync species gen 1-3`（若文件过大则 **不提交 JSON**，仅脚本 + README 一句「首次运行 sync」）

---

### Task 4: 平衡层 `effectiveHp` / `effectiveSpeed`

**Files:**
- Create: `engine-rpg/balance.ts`
- Test: `engine-rpg/balance.test.ts`

- [ ] **Step 1: 写测试** — 给定 `stats.hp`、`stats.spe`，返回正整数；同输入同输出（确定性）

- [ ] **Step 2: 实现** — MVP：`effectiveHp = stats.hp * k_hp`，`effectiveSpeed = stats.spe * k_spe`（常数写在 `balance.ts` 顶部，可日后改）

- [ ] **Step 3: Commit** — `feat(engine-rpg): balance helpers`

---

### Task 5: 开局抽 6（无重复物种）

**Files:**
- Create: `engine-rpg/draft.ts`
- Test: `engine-rpg/draft.test.ts`

- [ ] **Step 1: 写测试** — `seed` + catalog 至少 6 只可抽 id → `draftSix` 返回 6 个**互异** `species_id`

- [ ] **Step 2: 写测试** — 可抽 id &lt; 6 → 抛错或可辨识 `Result`

- [ ] **Step 3: 实现** — `mulberry32` 或 `seedrandom`（与现有 `engine/rng.ts` 可复用则抽成共享包或复制，**不**引入 `engine/` 对 `engine-rpg/` 的循环依赖；优先复制小函数到 `engine-rpg/rng.ts`）

- [ ] **Step 4: Commit** — `feat(engine-rpg): draft six unique species`

---

### Task 6: 对战核心 — 队列、先手、四招、伤害、击倒

**Files:**
- Create: `engine-rpg/battle.ts`
- Test: `engine-rpg/battle.test.ts`

- [ ] **Step 1: 写测试** — 双方各 6 只实例化（HP、四招占位），`step` 或 `applyMove`：仅当前行动方可动；比较 `effectiveSpeed` 决定**当回合**先手

- [ ] **Step 2: 写测试** — 伤害后 HP≤0 → active 出队，**下一个**从队列顶上场

- [ ] **Step 3: 写测试** — 一方 6 只全倒 → `winner` 对方

- [ ] **Step 4: 实现** — 最小伤害公式：`damage = max(1, floor(move.power * k) - defenseTerm)`（常数可调）

- [ ] **Step 5: Commit** — `feat(engine-rpg): battle loop and KO queue`

---

### Task 7: `web-rpg` Vite 壳 + S0 boot / 缓存检测

**Files:**
- Create: `vite.config.rpg.ts`、`web-rpg/index.html`、`web-rpg/main.ts`、`web-rpg/screens/boot.ts`
- Modify: `package.json` — `dev:rpg`、`build:rpg`

- [ ] **Step 1: Vite 能 `import` `engine-rpg`（路径 alias）**

- [ ] **Step 2: S0** — 尝试 `fetch('/data/rpg/species.json')`；失败则展示线框文档要求的**非空错误 + 重试**文案

- [ ] **Step 3: 手动** — `npm run dev:rpg`，控制台无报错

- [ ] **Step 4: Commit** — `feat(web-rpg): boot screen and data fetch`

---

### Task 8: S1 组队 — 热座生成 6 只 + 确认换手

**Files:**
- Create: `web-rpg/screens/draft.ts`
- Modify: `web-rpg/main.ts` — 状态机切屏

- [ ] **Step 1: UI** — 「当前操作：P0/P1」、六卡位占位、`生成 6 只`、`确认，交给对方`

- [ ] **Step 2: 逻辑** — 调用 `draftSix` 填充当前玩家队伍；双方 `ready` 后进入 S2

- [ ] **Step 3: 复核** @`.cursor/skills/pokemon-rpg-ui-ux-proxy/SKILL.md` 自检前三条

- [ ] **Step 4: Commit** — `feat(web-rpg): draft screen`

---

### Task 9: S2 对战 + S3 结果

**Files:**
- Create: `web-rpg/screens/battle.ts`、`web-rpg/screens/result.ts`
- Modify: `web-rpg/main.ts`

- [ ] **Step 1: S2** — 双方 active HP、四按钮（技能名来自引擎）、先手文案（比较速度）、待命数量

- [ ] **Step 2: S3** — 胜方、`再来一局` 回 S1

- [ ] **Step 3: Commit** — `feat(web-rpg): battle and result screens`

---

### Task 10: 文档与后续迭代入口

**Files:**
- Modify: `README.md`（根）— 增加 `npm run dev:rpg`、`npm run sync:species`、`npm exec vitest run --config vitest.config.rpg.ts`
- Create: `docs/superpowers/plans/2026-03-27-rpg-iteration-backlog.md`（可选）

- [ ] **Step 1: README 小节** — 说明 RPG 线与 PTCG `engine/` 并行；**六球旧 UI** 与 RPG 线区别一句话

- [ ] **Step 2: Commit** — `docs: RPG runbook and backlog pointer`

---

## Plan Review Loop（建议）

1. 将本计划路径与 [2026-03-27-rpg-battle-deck-pokeapi-design.md](../specs/2026-03-27-rpg-battle-deck-pokeapi-design.md) 交给 **plan-document-reviewer**（若环境可用），最多 3 轮修订。  
2. 若不可用：作者自行对照 **R1–R3** 与线框 **S0–S3** 通读一遍再开工。

---

## Execution Handoff

**Plan complete and saved to** `docs/superpowers/plans/2026-03-27-rpg-battle-engine-and-ui.md`.

**两种执行方式：**

1. **Subagent-Driven（推荐）** — 每个 Task 派生子代理，任务间 review；使用 **@superpowers:subagent-driven-development**。  
2. **Inline Execution** — 本会话顺序执行；使用 **@superpowers:executing-plans**，每 2～3 Task 设检查点。

**开工前：** 若使用 git worktree，先 **@superpowers:using-git-worktrees** 建隔离分支。

---

## 与你的诉求对齐（备忘）

| 说法 | 本计划处理方式 |
|------|----------------|
| 先 1～3 世代 | Task 3 + `generation_allowlist` 默认 `[1,2,3]` |
| 无重复 6 只 | Task 5 |
| 比速度出手 | Task 4 + Task 6 |
| 像宝可梦选招 | Task 6 + Task 9 |
| 抽卡酷炫后做 | 线框已留槽；本计划 **Task 8** 仅占位，不阻塞闭环 |
| PokeAPI 先调用 | Task 3；形象后换 | 见 IP spec |
