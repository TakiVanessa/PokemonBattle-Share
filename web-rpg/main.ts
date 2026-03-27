import { mountBootFetchError, mountBootLoading } from "./screens/boot.js";
import { mountDraft } from "./screens/draft.js";
import { mountS2Stub } from "./screens/s2-stub.js";
import { fetchSpeciesCatalog } from "./data/fetch-catalog.js";

const root = document.getElementById("app");
if (!root) {
  throw new Error("#app missing");
}
const app: HTMLElement = root;

async function run(): Promise<void> {
  mountBootLoading(app);
  try {
    const catalog = await fetchSpeciesCatalog();
    mountDraft(app, catalog, (teams) => {
      mountS2Stub(app, teams);
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    mountBootFetchError(app, msg, () => {
      void run();
    });
  }
}

void run();
