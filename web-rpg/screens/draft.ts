import { draftSix } from "engine-rpg/draft.js";
import type { Catalog, SpeciesId } from "engine-rpg/types.js";

import { officialArtworkUrl } from "../lib/sprite-url.js";

export type PlayerId = "P0" | "P1";

export type DraftTeams = { p0: SpeciesId[]; p1: SpeciesId[] };

/**
 * S1：热座组队 — 双方各生成 6 只（无重复物种），确认后交给对方；双方确认后进入下一屏。
 */
export function mountDraft(
  root: HTMLElement,
  catalog: Catalog,
  onComplete: (teams: DraftTeams) => void,
): void {
  const state = {
    operator: "P0" as PlayerId,
    teamP0: null as SpeciesId[] | null,
    teamP1: null as SpeciesId[] | null,
    p0Confirmed: false,
    p1Confirmed: false,
    error: null as string | null,
  };

  const nextSeed = () => (Math.floor(Math.random() * 0x7fff_ffff) >>> 0) ^ (Date.now() & 0xffff);

  const render = () => {
    const errBlock =
      state.error !== null
        ? `<p class="draft-err" role="alert">${escapeHtml(state.error)}</p>`
        : "";

    const p0Cards = renderTeamSlots(state.teamP0, catalog);
    const p1Cards = renderTeamSlots(state.teamP1, catalog);

    const canGenP0 = state.operator === "P0" && !state.p0Confirmed;
    const canGenP1 = state.operator === "P1" && !state.p1Confirmed;

    const canConfirmP0 =
      state.operator === "P0" && !state.p0Confirmed && state.teamP0 !== null && state.teamP0.length === 6;
    const canConfirmP1 =
      state.operator === "P1" && !state.p1Confirmed && state.teamP1 !== null && state.teamP1.length === 6;

    root.innerHTML = `
      <section class="draft" aria-labelledby="draft-title">
        <header class="panel" style="padding:1rem 1.25rem;margin-bottom:0.5rem;">
          <h1 id="draft-title">🎴 组队</h1>
          <p class="draft-meta">卡池：第 1～3 世代 · 双方各 6 只 · 物种不重复（引擎保证）</p>
        </header>
        <div class="draft-turn" aria-live="polite">
          <span class="label">当前操作方：</span>
          <strong class="who">${state.operator}</strong>
        </div>
        ${errBlock}
        <div class="draft-sides">
          <div class="draft-side">
            <h2>P0</h2>
            <div class="draft-grid" aria-label="P0 队伍">${p0Cards}</div>
            <div class="draft-actions">
              <button type="button" class="btn btn-primary" data-gen-p0 ${canGenP0 ? "" : "disabled"}>生成 6 只</button>
              <button type="button" class="btn btn-secondary" data-confirm-p0 ${canConfirmP0 ? "" : "disabled"}>确认，交给对方</button>
            </div>
          </div>
          <div class="draft-side">
            <h2>P1</h2>
            <div class="draft-grid" aria-label="P1 队伍">${p1Cards}</div>
            <div class="draft-actions">
              <button type="button" class="btn btn-primary" data-gen-p1 ${canGenP1 ? "" : "disabled"}>生成 6 只</button>
              <button type="button" class="btn btn-secondary" data-confirm-p1 ${canConfirmP1 ? "" : "disabled"}>确认，完成组队</button>
            </div>
          </div>
        </div>
      </section>`;

    root.querySelector("[data-gen-p0]")?.addEventListener("click", () => {
      state.error = null;
      const r = draftSix({ seed: nextSeed(), catalog });
      if (!r.ok) {
        state.error = r.error;
        render();
        return;
      }
      state.teamP0 = r.value;
      render();
    });
    root.querySelector("[data-gen-p1]")?.addEventListener("click", () => {
      state.error = null;
      const r = draftSix({ seed: nextSeed(), catalog });
      if (!r.ok) {
        state.error = r.error;
        render();
        return;
      }
      state.teamP1 = r.value;
      render();
    });
    root.querySelector("[data-confirm-p0]")?.addEventListener("click", () => {
      if (!canConfirmP0 || state.teamP0 === null) return;
      state.p0Confirmed = true;
      state.operator = "P1";
      state.error = null;
      render();
    });
    root.querySelector("[data-confirm-p1]")?.addEventListener("click", () => {
      if (!canConfirmP1 || state.teamP1 === null) return;
      state.p1Confirmed = true;
      state.error = null;
      onComplete({ p0: state.teamP0!, p1: state.teamP1! });
    });
  };

  render();
}

function renderTeamSlots(ids: SpeciesId[] | null, catalog: Catalog): string {
  const slots = Array.from({ length: 6 }, (_, i) => {
    const id = ids?.[i];
    if (id === undefined) {
      return `<div class="card slot empty" aria-label="空位 ${i + 1}"><span class="slot-q">?</span></div>`;
    }
    const rec = catalog.get(id);
    const name = rec?.name_key ?? `#${id}`;
    const src = escapeHtml(officialArtworkUrl(id));
    return `<div class="card slot filled" aria-label="位置 ${i + 1}">
      <img class="card-thumb" src="${src}" alt="" width="48" height="48" loading="lazy" decoding="async" />
      <span class="card-name">${escapeHtml(name)}</span>
    </div>`;
  });
  return slots.join("");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
