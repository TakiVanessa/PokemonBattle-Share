# PokemonBattle-Share

宝可梦对战相关仓库：**规格与设计文档**在 [`docs/superpowers/specs/`](docs/superpowers/specs/README.md)；实现代码可按分支 / worktree 管理。

## 两条产品线（不要混在同一套 `applyCommand` 里）

| 线 | 目录 / 说明 | 规则取向 |
|----|-------------|----------|
| **PTCG 向 MVP 热座** | 计划中对应 `engine/`、`web/`（六格精灵球 **仅表现**：1 上场 + 5 备战） | 精简卡牌规则（牌库、奖赏、回合阶段等） |
| **RPG 向热座（1～3 世代物种池）** | `engine-rpg/`、`web-rpg/` | 开局各 6 只、1v1、比速度出手、出战队列；**与「六球」旧 UI 的区别**：旧 UI 是 **PTCG 战场布局的掌机感**，RPG 线是 **物种池 + 回合制对战** 的另一套前端与引擎。 |

RPG 实现计划：[docs/superpowers/plans/2026-03-27-rpg-battle-engine-and-ui.md](docs/superpowers/plans/2026-03-27-rpg-battle-engine-and-ui.md)。  
后续迭代备忘：[docs/superpowers/plans/2026-03-27-rpg-iteration-backlog.md](docs/superpowers/plans/2026-03-27-rpg-iteration-backlog.md)。

## RPG 线：常用命令（在 **含 `package.json` 的 RPG 工程根目录** 执行）

若使用 git worktree，一般为 `.worktrees/<branch>/` 等路径，请在该目录下执行：

```bash
npm install
npm run sync:species    # 生成 data/rpg/species.json（需网络，默认忽略不入库）
npm run dev:rpg         # Vite 开发服，打开 web-rpg
npm run test:rpg        # 引擎 vitest（等价于 vitest run --config vitest.config.rpg.ts）
npm run build:rpg       # 前端生产构建
npm run verify:rpg      # 合并前建议：test:rpg + tsc（web）+ build:rpg
```

首次若无 `species.json`，S0 会提示错误；按上述 `sync:species` 生成即可。

## 远程仓库

```bash
git remote add origin https://github.com/TakiVanessa/PokemonBattle-Share.git
git push -u origin main
```

若尚未配置 GitHub 凭据，请使用 [HTTPS + Personal Access Token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token) 或 [SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)。
