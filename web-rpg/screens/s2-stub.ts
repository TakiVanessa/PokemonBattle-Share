import type { DraftTeams } from "./draft.js";

/** Task 9 将替换为真实对战屏；此处仅占位。 */
export function mountS2Stub(root: HTMLElement, teams: DraftTeams): void {
  root.innerHTML = `
    <section class="s2-stub">
      <h1>组队完成</h1>
      <p class="meta">双方已确认队伍。对战界面将在下一任务接入（S2）。</p>
      <div class="stub-teams">
        <div>
          <h2>P0</h2>
          <p class="ids">${teams.p0.join(", ")}</p>
        </div>
        <div>
          <h2>P1</h2>
          <p class="ids">${teams.p1.join(", ")}</p>
        </div>
      </div>
    </section>`;
}
