import type { Catalog } from "engine-rpg/types.js";

import { mountBootFetchError, mountBootLoading } from "./screens/boot.js";
import { mountBattle } from "./screens/battle.js";
import { mountDraft } from "./screens/draft.js";
import { mountResult } from "./screens/result.js";
import { fetchSpeciesCatalog } from "./data/fetch-catalog.js";

const root = document.getElementById("app");
if (!root) {
  throw new Error("#app missing");
}
const app: HTMLElement = root;

function startBattleFlow(catalog: Catalog): void {
  mountDraft(app, catalog, (teams) => {
    mountBattle(app, catalog, teams, (winner) => {
      mountResult(app, winner, () => {
        startBattleFlow(catalog);
      });
    });
  });
}

async function run(): Promise<void> {
  mountBootLoading(app);
  try {
    const catalog = await fetchSpeciesCatalog();
    startBattleFlow(catalog);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    mountBootFetchError(app, msg, () => {
      void run();
    });
  }
}

void run();
