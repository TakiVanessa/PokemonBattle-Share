# 卡牌数据格式与版本策略（A / C 共用）

**版本**：1.0  
**关联**：[MVP 规则](./2026-03-25-mvp-rules.md)、[领域模型](./2026-03-25-domain-model-and-engine.md)

---

## 1. 目标

1. 卡面内容**数据驱动**，避免硬编码在规则引擎内。  
2. **规则引擎版本**与**内容版本**分离：同一引擎可加载多扩展包（官方向 A 与原创 C）。  
3. **可演进**：新增字段向后兼容（可选字段 + 默认值）；破坏性变更升主版本并走迁移说明。

---

## 2. 顶层版本对象

建议仓库或构建产物中包含：

```json
{
  "schema_version": "1.0.0",
  "ruleset_id": "ptcg_subset_mvp",
  "ruleset_version": "1.0.0",
  "content_packs": [
    { "pack_id": "core_mvp", "version": "1.0.0", "kind": "standard" },
    { "pack_id": "creator_s01", "version": "0.1.0", "kind": "custom" }
  ]
}
```

| 字段 | 含义 |
|------|------|
| `schema_version` | **本 JSON schema** 的版本（卡字段结构变更时递增） |
| `ruleset_id` + `ruleset_version` | 与引擎内实现的规则子集对应；MVP 与后续 PTCG 对齐递增 |
| `content_packs` | 卡池来源列表；`kind`: `standard`（向 A 靠拢） / `custom`（C 原创） |

构建「可玩牌组」时：校验牌组仅引用已声明的 pack、且满足格式与禁限表。

---

## 3. 卡定义（逻辑层，非美术）

单张卡建议最小结构（示例用 JSON；可用 YAML 等价）：

```json
{
  "id": "pkmn_dummy_001",
  "schema_version": "1.0.0",
  "pack_id": "core_mvp",
  "supertype": "POKEMON",
  "name_key": "card.pkmn_dummy_001.name",
  "stage": "BASIC",
  "hp": 60,
  "types": ["FIRE"],
  "weakness": null,
  "resistance": null,
  "retreat_cost": ["COLORLESS"],
  "attacks": [
    {
      "id": "ember",
      "cost": ["FIRE"],
      "damage": 20,
      "effect_ref": null
    }
  ],
  "abilities": [],
  "tags": [],
  "metadata": { "illustration_ref": "art:placeholder:001" }
}
```

**训练家 / 能量** 使用相同 `supertype` 区分（`TRAINER`, `ENERGY`），字段按类型可选。

---

## 4. 效果与「向 A 靠拢」

- **MVP**：`effect_ref` 可为 `null`；仅支持**伤害 + 简单常量**（见引擎实现清单）。  
- **扩展 A**：`effect_ref` 指向 **效果定义**（ID + 参数），引擎内实现 PTCG 子集。  
- **扩展 C**：原创效果使用 **独立命名空间**，例如 `effect_ref: "custom.s01.draw_2"`，避免与标准 ID 冲突。

---

## 5. 原创内容（C）专用扩展字段（可选）

与标准卡共用 schema，推荐使用 `metadata` 与 `tags`：

| 字段 | 用途 |
|------|------|
| `tags` | 如 `["creator_s01", "experimental"]`，用于赛制与过滤 |
| `metadata.creator_id` | 原创作者或内部账号 ID（线上用） |
| `metadata.balance_group` | 平衡性分组，便于禁限 |

不改变引擎主流程；**禁赛**由赛制规则在组牌时拒绝某些 `tags`。

---

## 6. 版本兼容策略

1. **Patch**：文案、数值微调；同 `schema_version` 下兼容。  
2. **Minor**：新增可选字段、新 `effect_ref`；旧客户端可忽略未知字段（若做客户端分发）。  
3. **Major**：重命名字段、改变 `attacks` 结构；需提供迁移脚本或并行卡 ID。

**规则引擎**：通过 `ruleset_version` 声明支持的 `effect_ref` 集合；加载卡时 **拒绝未知 mandatory 效果** 或降级为「未实现」并记录日志（开发期严格、发布期需明确策略）。

---

## 7. 本地化与展示

- 引擎与逻辑层只引用 `name_key` 等键；**实际字符串**在表现层按语言加载（见 [IP 与表现层](./2026-03-25-presentation-and-ip.md)）。  
- 卡面数值进引擎；**插图**仅 `illustration_ref`，不参与规则计算。
