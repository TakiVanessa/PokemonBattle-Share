# PokemonBattle-Share

宝可梦卡牌对战项目（规划与规格阶段）。设计文档见 [`docs/superpowers/specs/`](docs/superpowers/specs/README.md)。

## RPG 线（`engine-rpg` / `web-rpg`）

首次拉取第 1～3 世代物种缓存（需网络，约 2～5 分钟，受 PokeAPI 与本地间隔限制）：

```bash
npm install
npm run sync:species
```

生成 `data/rpg/species.json`（已 `.gitignore`，不入库）。开发可用小样本 `data/rpg/species.sample.json`。

## 远程仓库

```bash
git remote add origin https://github.com/TakiVanessa/PokemonBattle-Share.git
git push -u origin main
```

若尚未配置 GitHub 凭据，请使用 [HTTPS + Personal Access Token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token) 或 [SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)。
