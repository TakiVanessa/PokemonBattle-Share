import { K_DAMAGE } from "engine-rpg/battle.js";

import { mountBoot } from "./screens/boot.js";

const app = document.getElementById("app");
if (!app) {
  throw new Error("#app missing");
}

if (import.meta.env.DEV) {
  console.debug("engine-rpg/battle K_DAMAGE", K_DAMAGE);
}
mountBoot(app);
