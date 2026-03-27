# 领域模型与可测试规则引擎边界

**版本**：1.0  
**关联**：[MVP 一页纸规则](./2026-03-25-mvp-rules.md)

---

## 1. 设计原则

1. **单一真相源**：对局状态只存在于**不可变或可版本化的游戏状态**对象中；UI 仅渲染与提交**意图明确的命令**。  
2. **纯函数核心**：`applyCommand(state, command) -> Result<newState, EngineError>`，便于单元测试与回放。  
3. **热座即多玩家 ID**：两名玩家 `P0` / `P1`（或 `PlayerId` 枚举）；无网络时由 UI 根据当前回合高亮「轮到谁」。  
4. **与表现层解耦**：引擎不依赖渲染、输入设备或平台。

---

## 2. 核心实体（领域名词）

| 实体 | 说明 |
|------|------|
| `GameState` | 完整对局快照：双方区域、回合、阶段、随机数种子或洗牌结果、规则配置常量 |
| `PlayerId` | `P0` \| `P1` |
| `CardInstance` | 某张牌在本局中的唯一实例 ID + 对应卡定义 ID（来自内容管线） |
| `Zone` | 牌库、手牌、战斗位、备战区（索引 0–4）、弃牌、奖赏（可建模为隐藏列表） |
| `PokemonInstance` | 附着的能量列表、当前 HP、状态（MVP 可省略异常） |
| `TurnPhase` | 与 MVP 对齐：`TurnStart`, `Draw`, `Main`, `Attack`, `TurnEnd`（可再细分） |

---

## 3. 状态分层（建议）

```mermaid
flowchart TB
  subgraph engine [规则引擎_纯逻辑]
    GS[GameState]
    CMD[Command]
    APP[applyCommand]
  end
  subgraph content [内容层]
    DEF[卡定义_ID_数值_文本]
  end
  subgraph ui [表现层]
    VIEW[视图状态_仅展示]
    INPUT[用户操作_转为_Command]
  end
  DEF --> GS
  APP --> GS
  INPUT --> CMD
  CMD --> APP
  GS --> VIEW
```

- **GameState** 引用卡定义只通过 **ID + 快照所需字段**（避免引擎持有整张卡图资源）。  
- **随机性**：洗牌结果在开局确定并记入状态，或保存 `rng_seed` 以便**确定性回放**（测试与线上仲裁友好）。

---

## 4. 命令（Command）边界

所有玩家操作均为**显式命令**；引擎校验合法性后更新状态。

**MVP 建议命令族（示例，实现时可细化命名）：**

| 命令 | 含义 |
|------|------|
| `StartGame` | 初始化状态、洗牌、起手、放置奖赏 |
| `PlayBasicPokemon` | 手牌 → 备战空位 |
| `AttachEnergy` | 手牌能量 → 指定己方宝可梦 |
| `PlayTrainer` | 打出训练家并解析其 MVP 子集效果 |
| `Retreat` | 支付费用并交换战斗位与备战 |
| `DeclareAttack` | 选择招式索引，结算伤害与拿奖 |
| `EndTurn` | 结束回合并切换 `current_player` |

非法命令返回**结构化错误**（如 `NotYourTurn`, `IllegalPhase`, `CannotAffordRetreat`），便于 UI 提示与测试断言。

---

## 5. 可测试性要求

1. **无 UI 单测**：给定初始 `GameState` 与命令序列，断言最终胜负、手牌数、奖赏数。  
2. **黄金回放**：将「种子 + 命令列表」序列化，回归测试防规则回归。  
3. **合法操作枚举**（可选 API）：`legalCommands(state, playerId)` 供 UI 高亮按钮与 AI 使用。

---

## 6. 热座与未来的线上模式

| 模式 | 行为 |
|------|------|
| 热座 | 同一进程；`current_player` 决定谁可发令；UI 可要求「确认换手」防误触 |
| 未来线上 | 同一套 `applyCommand`；网络层只同步**命令与状态哈希**或**服务端权威状态** |

引擎边界保持不变，仅增加传输与鉴权层。

---

## 7. 错误处理（约定）

- **不抛裸异常**：规则违反返回 `Err`，便于边界清晰与国际化错误文案。  
- **不部分应用**：单条命令要么完全成功，要么状态不变（事务语义）。
