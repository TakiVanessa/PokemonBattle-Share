import type { PlayerId } from "engine-rpg/battle.js";

import { playerDisplayName } from "../lib/player-label.js";

/**
 * S3：胜负与再来一局。
 */
export function mountResult(
  root: HTMLElement,
  winner: PlayerId,
  onPlayAgain: () => void,
): void {
  const who = playerDisplayName(winner);
  root.innerHTML = `
    <section class="result panel" aria-live="polite">
      <h1>🏆 对局结束</h1>
      <p class="result-winner">胜方：<strong>${who}</strong></p>
      <div class="result-actions">
        <button type="button" class="btn btn-primary" data-again>再来一局</button>
      </div>
    </section>`;
  root.querySelector("[data-again]")?.addEventListener("click", () => {
    onPlayAgain();
  });
}
