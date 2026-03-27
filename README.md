# PokemonBattle（RPG 线工程）

本目录为 **RPG 向** 实现：`engine-rpg/`（纯逻辑 + Vitest）、`web-rpg/`（Vite）、`data/rpg/`（物种缓存）、`scripts/sync-species-gen123.ts`。

与 **PTCG 向 MVP**（`engine/` 与 `web/` 六球热座）**并行**，规则与入口不同；仓库根目录 `README.md` 有对照说明。

## 前置：物种缓存

首次或 CI 无缓存时（`data/rpg/species.json` 默认不入库）：

```bash
npm install
npm run sync:species
```

生成约第 1～3 世代物种表；也可仅用 `data/rpg/species.sample.json` 做引擎小样本测试。

## 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev:rpg` | 启动 Vite（`web-rpg`），浏览器访问终端提示的 URL |
| `npm run build:rpg` | 构建到 `dist-rpg/`（会先尝试拷贝 `species.json` 到 `web-rpg/public/data/rpg/`） |
| `npm run verify:rpg` | **合并前建议**：单测 + 前端类型检查 + 生产构建（与 CI 门禁一致） |
| `npm run test:rpg` | `vitest run --config vitest.config.rpg.ts` |
| `npm run test:e2e` | Playwright：启动 dev 服并截图 `test-results/web-rpg-draft.png`（需已 `npx playwright install chromium`） |
| `npm run sync:species` | 拉取 PokeAPI，写入 `data/rpg/species.json` |

## 远程仓库

```bash
git remote add origin https://github.com/TakiVanessa/PokemonBattle-Share.git
git push -u origin main
```

若尚未配置 GitHub 凭据，请使用 [HTTPS + Personal Access Token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token) 或 [SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)。
