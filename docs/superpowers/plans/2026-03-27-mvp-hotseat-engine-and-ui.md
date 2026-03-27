# MVP 热座对战（规则引擎 + 六精灵球观感 UI）实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use @superpowers:subagent-driven-development (recommended) or @superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在桌面浏览器中交付可玩的热座 MVP：底层仍为 spec 中的 **PTCG 向精简规则**（牌库、手牌、奖赏、1 战斗位 + 5 备战）；**表现层**用「双方各 6 个精灵球槽位」模拟掌机宝可梦对战的**直观布局**（1 只上场 + 5 只后备与 spec 一致），便于你第一次做游戏也能先看到完整闭环，再按反馈迭代。

**Architecture:** 采用 **TypeScript 单仓**：`engine/` 为纯逻辑（无 DOM），`applyCommand` + 不可变或显式拷贝状态；`web/` 为最小 UI（Vite），只把 `GameState` 渲染为「六球」战场并把点击转为 `Command`。**掌机感**只影响 UI 布局与资源键（`illustration_ref`），不改变 spec 中的回合与区域语义。后续改进（动画、音效、更多规则）挂在同一引擎边界外。

**Tech Stack:** Node.js LTS、`pnpm`（或 `npm`）、TypeScript 5.x、Vite 5.x、Vitest（引擎单测）、浏览器目标为现代 evergreen（桌面优先）。

**Spec 依据:** [2026-03-25-mvp-rules.md](../specs/2026-03-25-mvp-rules.md)、[2026-03-25-domain-model-and-engine.md](../specs/2026-03-25-domain-model-and-engine.md)、[2026-03-25-card-data-and-versioning.md](../specs/2026-03-25-card-data-and-versioning.md)。**说明：** 「六精灵球」= **1 活跃 + 5 后备** 的可视化命名；若你日后希望改成纯 RPG 回合制，需另开 spec 再改引擎，本计划不混入。

---

## 文件结构（拟创建）

| 路径 | 职责 |
|------|------|
| `package.json` | workspace 脚本：`test`、`dev`、`build` |
| `tsconfig.json` / `tsconfig.node.json` | 严格模式 |
| `vitest.config.ts` | 仅 `engine/**` 默认跑单测 |
| `engine/types.ts` | `PlayerId`、`TurnPhase`、`EngineError` |
| `engine/config.ts` | `deck_size`、`prize_count`、`bench_max`（5）、`party_slots`（6，仅 UI/校验用常量）等 |
| `engine/state.ts` | `GameState` 形状与辅助拷贝 |
| `engine/apply.ts` | `applyCommand(state, command)` |
| `engine/commands.ts` | 命令判别与合法集（可选 `legalCommands`） |
| `engine/cards.ts` | 加载 JSON 卡定义、组牌校验（MVP 最小集） |
| `content/mvp/` | 少量 `*.json` 假卡与两份 40 张预组 |
| `web/index.html` | 入口 |
| `web/main.ts` | 挂载 UI、热座换手提示 |
| `web/render.ts` | 将 state 映射为 DOM（六球布局） |
| `web/style.css` | 极简样式，区分当前行动方 |

---

### Task 1: 仓库脚手架与测试跑通

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `engine/placeholder.test.ts`

- [ ] **Step 1: 添加依赖与脚本**

在 `package.json` 中设置 `type: module`，脚本：`"test": "vitest run"`、`"test:watch": "vitest"`。

- [ ] **Step 2: 写第一个冒烟测试**

```ts
// engine/placeholder.test.ts
import { describe, it, expect } from 'vitest';

describe('toolchain', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 3: 安装并运行**

Run: `pnpm install`（或 `npm install`）  
Run: `pnpm exec vitest run`  
Expected: 1 passed

- [ ] **Step 4: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts engine/placeholder.test.ts
git commit -m "chore: scaffold TS + vitest"
```

---

### Task 2: 规则常量与 `GameState` 空壳

**Files:**
- Create: `engine/config.ts`, `engine/types.ts`, `engine/state.ts`
- Test: `engine/state.test.ts`

- [ ] **Step 1: 写失败测试 — 配置默认值**

```ts
// engine/state.test.ts
import { describe, it, expect } from 'vitest';
import { DEFAULT_RULES } from './config';

describe('DEFAULT_RULES', () => {
  it('matches MVP spec defaults', () => {
    expect(DEFAULT_RULES.deck_size).toBe(40);
    expect(DEFAULT_RULES.prize_count).toBe(4);
    expect(DEFAULT_RULES.bench_max).toBe(5);
  });
});
```

- [ ] **Step 2: 运行确认失败** — `vitest run engine/state.test.ts` — Expected: 模块不存在或导入失败

- [ ] **Step 3: 最小实现**

```ts
// engine/config.ts
export const DEFAULT_RULES = {
  deck_size: 40,
  prize_count: 4,
  bench_max: 5,
  /** 与 bench_max + 活跃位一致，供 UI 精灵球数量使用 */
  party_slot_count: 6,
} as const;
```

在 `types.ts` 中定义 `PlayerId = 'P0' | 'P1'`，`TurnPhase` 枚举与 spec 对齐（`Draw | Main | Attack | TurnEnd` 等最小集）。

- [ ] **Step 4: 测试通过**

Run: `pnpm exec vitest run engine/state.test.ts` — Expected: PASS

- [ ] **Step 5: Commit** — `feat(engine): add DEFAULT_RULES and types`

---

### Task 3: `StartGame` — 洗牌、起手、奖赏（TDD）

**Files:**
- Create: `engine/rng.ts`（可种子 `mulberry32` 或 `seedrandom`）
- Modify: `engine/apply.ts`, `engine/state.ts`
- Test: `engine/start-game.test.ts`

- [ ] **Step 1: 写失败测试** — 给定固定种子，双方牌库张数、奖赏张数、手牌 7 张

- [ ] **Step 2: 实现 `StartGame` 命令** — 仅基础宝可梦卡组路径（先无训练家能量也可，或最小三种类型）

- [ ] **Step 3: 运行测试** — Expected: PASS

- [ ] **Step 4: Commit** — `feat(engine): StartGame with seeded shuffle`

---

### Task 4: 主要阶段命令 — `PlayBasicPokemon`、`AttachEnergy`、`EndTurn`

**Files:**
- Modify: `engine/apply.ts`
- Test: `engine/main-phase.test.ts`

- [ ] **Step 1: 测试** — 从手牌打出基础到空备战位；备战满 5 时拒绝

- [ ] **Step 2: 测试** — 每回合附着 1 张基础能量；非法目标失败

- [ ] **Step 3: 测试** — `EndTurn` 切换 `current_player` 与阶段重置

- [ ] **Step 4: Commit** — `feat(engine): main phase basics`

---

### Task 5: 攻击与击倒 — `DeclareAttack`、拿奖赏

**Files:**
- Modify: `engine/apply.ts`
- Test: `engine/combat.test.ts`

- [ ] **Step 1: 测试** — 招式造成伤害，HP≤0 时进弃牌、对手抽 1 奖赏（或按 spec）

- [ ] **Step 2: 测试** — 先手第一回合不可攻击（若状态机已建模）

- [ ] **Step 3: Commit** — `feat(engine): attack and prizes`

---

### Task 6: 胜负条件

**Files:**
- Test: `engine/win.test.ts`
- Modify: `engine/apply.ts`（每次状态变更后检查终局）

- [ ] **Step 1: 测试** — 奖赏拿完胜；牌库空且需抽牌败；无战斗宝可梦且无后备可顶上败

- [ ] **Step 2: Commit** — `feat(engine): win/lose detection`

---

### Task 7: 最小卡数据与组牌校验

**Files:**
- Create: `content/mvp/cards.json`, `content/mvp/starter-p0.json`（牌表列表）
- Create: `engine/cards.ts`
- Test: `engine/cards.test.ts`

- [ ] **Step 1: 测试** — 40 张、同名≤4、仅允许卡种

- [ ] **Step 2: Commit** — `feat(content): MVP card JSON and deck validation`

---

### Task 8: Vite 热座 UI — 六精灵球布局

**Files:**
- Create: `vite.config.ts`, `web/index.html`, `web/main.ts`, `web/render.ts`, `web/style.css`

- [ ] **Step 1: 脚手架** — `pnpm add -D vite`；根目录脚本 `"dev": "vite"`、`"build": "tsc && vite build"`

- [ ] **Step 2: 布局约定** — 每名玩家一行 **6 个槽**：索引 0 为**战斗位**（可高亮「上场中」），索引 1–5 为备战，空槽显示空精灵球轮廓

- [ ] **Step 3: 行为** — 显示当前回合玩家；按钮：结束回合、（若有）打出基础、附着、攻击列表

- [ ] **Step 4: 手动验收** — `pnpm dev`，两人轮流点操作，无控制台报错

- [ ] **Step 5: Commit** — `feat(web): hotseat MVP with six-slot party UI`

---

### Task 9: 文档与后续迭代入口

**Files:**
- Create: `docs/superpowers/plans/2026-03-27-mvp-iteration-backlog.md`（可选，或 README 一节）

- [ ] **Step 1: 在 `README.md` 增加** — 如何 `pnpm test`、`pnpm dev`；说明「六球」与 spec 对应关系

- [ ] **Step 2: 列出故意延后的改进** — 动画、音效、撤退、训练家效果全集、进化、联机

- [ ] **Step 3: Commit** — `docs: MVP runbook and backlog pointers`

---

## Plan Review Loop（建议）

1. 将本计划路径与 spec 目录交给 **plan-document-reviewer**（若环境可用），按插件说明最多 3 轮修订。  
2. 若不可用：你本地通读「Task 顺序 + 文件表」即可开干。

---

## Execution Handoff

**Plan complete and saved to** `docs/superpowers/plans/2026-03-27-mvp-hotseat-engine-and-ui.md`.

**两种执行方式：**

1. **Subagent-Driven（推荐）** — 每个 Task 派生子代理，任务间 review，迭代快。需使用 **@superpowers:subagent-driven-development**。  
2. **Inline Execution** — 本会话或单会话内按 Task 顺序执行，使用 **@superpowers:executing-plans**，设检查点便于你验收。

**你更倾向哪一种？** 若无需形式化二选一，可直接从 **Task 1** 开始让实现代理按步提交。

---

## 与你的新诉求的对齐说明

| 你的说法 | 本计划处理方式 |
|----------|----------------|
| 像任天堂对战、双方最多 6 个精灵球 | UI 用 **6 槽位** 表示「1 上场 + 5 后备」，与 spec 中战场人数一致，**观感**靠近掌机 |
| 第一次做游戏、先看 MVP 效果 | 引擎优先、UI 极简；**不在 MVP 塞** 动画与复杂规则 |
| 改进后面再加 | Task 9 明确 backlog；引擎边界稳定后加表现与规则更安全 |

若你希望在 **数据层** 也把队伍叫做 `party[6]` 而不是 `active+bench`，可在 Task 2 增加一次重构任务：**内部仍用 active+bench，对外暴露 `getPartySlots()` 映射为长度 6 的视图模型** — 与现有计划兼容，无需改 spec 胜负逻辑。
