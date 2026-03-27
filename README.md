# PokemonBattle（RPG 线工程）

宝可梦对战相关仓库：**规格与设计文档**在 [`docs/superpowers/specs/`](docs/superpowers/specs/README.md)；实现代码可按分支 / worktree 管理。

## 两条产品线（不要混在同一套 `applyCommand` 里）

| 线 | 目录 / 说明 | 规则取向 |
|----|-------------|----------|
| **PTCG 向 MVP 热座** | 计划中对应 `engine/`、`web/`（六格精灵球 **仅表现**：1 上场 + 5 备战） | 精简卡牌规则（牌库、奖赏、回合阶段等） |
| **RPG 向热座（1～3 世代物种池）** | `engine-rpg/`、`web-rpg/` | 开局各 6 只、1v1、比速度出手、出战队列；**与「六球」旧 UI 的区别**：旧 UI 是 **PTCG 战场布局的掌机感**，RPG 线是 **物种池 + 回合制对战** 的另一套前端与引擎。 |

RPG 实现计划：[docs/superpowers/plans/2026-03-27-rpg-battle-engine-and-ui.md](docs/superpowers/plans/2026-03-27-rpg-battle-engine-and-ui.md)。  
后续迭代备忘：[docs/superpowers/plans/2026-03-27-rpg-iteration-backlog.md](docs/superpowers/plans/2026-03-27-rpg-iteration-backlog.md)。

本目录在 `main` 上包含 **RPG 向** 实现：`engine-rpg/`（纯逻辑 + Vitest）、`web-rpg/`（Vite）、`data/rpg/`（物种缓存）、`scripts/sync-species-gen123.ts`。

## RPG 线：常用命令（在 **含 `package.json` 的 RPG 工程根目录** 执行）

仓库根即 RPG 工程根时：

```bash
npm install
npm run sync:species    # 生成 data/rpg/species.json（需网络，默认忽略不入库）
npm run dev:rpg         # Vite 开发服，打开 web-rpg
npm run test:rpg        # 引擎 vitest（等价于 vitest run --config vitest.config.rpg.ts）
npm run build:rpg       # 前端生产构建
npm run verify:rpg      # 合并前建议：test:rpg + tsc（web）+ build:rpg
npm run test:e2e        # Playwright（需已 npx playwright install chromium）
```

首次若无 `species.json`，S0 会提示错误；按上述 `sync:species` 生成即可。也可仅用 `data/rpg/species.sample.json` 做引擎小样本测试。

| 命令 | 说明 |
|------|------|
| `npm run dev:rpg` | 启动 Vite（`web-rpg`） |
| `npm run build:rpg` | 构建到 `dist-rpg/`（会先尝试拷贝 `species.json` 到 `web-rpg/public/data/rpg/`） |
| `npm run verify:rpg` | **合并前建议**：单测 + 前端类型检查 + 生产构建 |

## 远程仓库

```bash
git remote add origin https://github.com/TakiVanessa/PokemonBattle-Share.git
git push -u origin main
```

若尚未配置 GitHub 凭据，请使用 [HTTPS + Personal Access Token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token) 或 [SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)。
