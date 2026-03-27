import { draftSix } from "engine-rpg/draft.js";
import type { Catalog, SpeciesId } from "engine-rpg/types.js";

import { officialArtworkUrl } from "../lib/sprite-url.js";
import { playerDisplayName } from "../lib/player-label.js";
import { speciesDisplayName } from "../lib/species-label.js";
import { translateEngineError } from "../lib/ui-errors.js";
import { fetchSpeciesNameZh } from "../lib/species-name-zh.js";
import {
  draftRevealTier,
  revealDelayMs,
  type DraftRevealTier,
} from "../lib/species-draft-tier.js";

export type PlayerId = "P0" | "P1";

export type DraftTeams = { p0: SpeciesId[]; p1: SpeciesId[] };

type RevealState =
  | { kind: "none" }
  | { kind: "reveal"; side: PlayerId; ids: SpeciesId[]; index: number };

/**
 * S1：热座组队 — 抽卡逐张展示 → 六格确认；全中文文案。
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
    reveal: { kind: "none" } as RevealState,
    /** PokeAPI 补全的中文名（当 species.json 无 name_zh 时） */
    zhNames: {} as Record<number, string>,
  };

  const nextSeed = (): number => {
    const w = globalThis as unknown as { __E2E_DRAFT_SEED__?: number };
    if (typeof w.__E2E_DRAFT_SEED__ === "number") {
      const s = w.__E2E_DRAFT_SEED__;
      delete w.__E2E_DRAFT_SEED__;
      return s >>> 0;
    }
    return (Math.floor(Math.random() * 0x7fff_ffff) >>> 0) ^ (Date.now() & 0xffff);
  };

  const runRevealSequence = (side: PlayerId, ids: SpeciesId[]) => {
    let i = 0;
    const tick = () => {
      if (i >= ids.length) {
        if (side === "P0") state.teamP0 = ids;
        else state.teamP1 = ids;
        state.reveal = { kind: "none" };
        render();
        return;
      }
      state.reveal = { kind: "reveal", side, ids, index: i };
      render();
      const id = ids[i]!;
      const rec = catalog.get(id);
      const tier = draftRevealTier(rec);
      const delay = revealDelayMs(tier);
      i += 1;
      window.setTimeout(tick, delay);
    };
    tick();
  };

  const render = () => {
    const errBlock =
      state.error !== null
        ? `<p class="draft-err" role="alert">${escapeHtml(state.error)}</p>`
        : "";

    const p0Cards = renderTeamSlots(state.teamP0, catalog, state.zhNames);
    const p1Cards = renderTeamSlots(state.teamP1, catalog, state.zhNames);

    const canGenP0 = state.operator === "P0" && !state.p0Confirmed && state.reveal.kind === "none";
    const canGenP1 = state.operator === "P1" && !state.p1Confirmed && state.reveal.kind === "none";

    const canConfirmP0 =
      state.operator === "P0" &&
      !state.p0Confirmed &&
      state.teamP0 !== null &&
      state.teamP0.length === 6 &&
      state.reveal.kind === "none";
    const canConfirmP1 =
      state.operator === "P1" &&
      !state.p1Confirmed &&
      state.teamP1 !== null &&
      state.teamP1.length === 6 &&
      state.reveal.kind === "none";

    const overlay =
      state.reveal.kind === "reveal"
        ? renderRevealOverlay(
            state.reveal.side,
            state.reveal.ids,
            state.reveal.index,
            catalog,
            state.zhNames,
          )
        : "";

    root.innerHTML = `
      <section class="draft" aria-labelledby="draft-title">
        <header class="panel" style="padding:1rem 1.25rem;margin-bottom:0.5rem;">
          <h1 id="draft-title">🎴 组队抽卡</h1>
          <p class="draft-meta">卡池：第 1～3 世代 · 双方各 6 只 · 物种不重复</p>
        </header>
        <div class="draft-turn" aria-live="polite">
          <span class="label">当前操作方：</span>
          <strong class="who">${playerDisplayName(state.operator)}</strong>
        </div>
        ${errBlock}
        <div class="draft-sides">
          <div class="draft-side">
            <h2>玩家一（P0）</h2>
            <div class="draft-grid" aria-label="P0 队伍">${p0Cards}</div>
            <div class="draft-actions">
              <button type="button" class="btn btn-primary" data-gen-p0 ${canGenP0 ? "" : "disabled"}>抽取 6 只宝可梦</button>
              <button type="button" class="btn btn-secondary" data-confirm-p0 ${canConfirmP0 ? "" : "disabled"}>确认，交给对方</button>
            </div>
          </div>
          <div class="draft-side">
            <h2>玩家二（P1）</h2>
            <div class="draft-grid" aria-label="P1 队伍">${p1Cards}</div>
            <div class="draft-actions">
              <button type="button" class="btn btn-primary" data-gen-p1 ${canGenP1 ? "" : "disabled"}>抽取 6 只宝可梦</button>
              <button type="button" class="btn btn-secondary" data-confirm-p1 ${canConfirmP1 ? "" : "disabled"}>确认，完成组队</button>
            </div>
          </div>
        </div>
        ${overlay}
      </section>`;

    root.querySelector("[data-gen-p0]")?.addEventListener("click", () => {
      state.error = null;
      const r = draftSix({ seed: nextSeed(), catalog });
      if (!r.ok) {
        state.error = translateEngineError(r.error);
        render();
        return;
      }
      runRevealSequence("P0", r.value);
    });
    root.querySelector("[data-gen-p1]")?.addEventListener("click", () => {
      state.error = null;
      const r = draftSix({ seed: nextSeed(), catalog });
      if (!r.ok) {
        state.error = translateEngineError(r.error);
        render();
        return;
      }
      runRevealSequence("P1", r.value);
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

    const needZhSet = new Set<SpeciesId>();
    const wantZh = (id: SpeciesId) => {
      if (catalog.get(id)?.name_zh) return;
      if (state.zhNames[id]) return;
      needZhSet.add(id);
    };
    if (state.teamP0) state.teamP0.forEach(wantZh);
    if (state.teamP1) state.teamP1.forEach(wantZh);
    if (state.reveal.kind === "reveal") state.reveal.ids.forEach(wantZh);
    const needZh = [...needZhSet];
    if (needZh.length > 0) {
      void Promise.all(needZh.map((id) => fetchSpeciesNameZh(id))).then((names) => {
        let changed = false;
        needZh.forEach((id, i) => {
          const zh = names[i];
          if (zh && state.zhNames[id] !== zh) {
            state.zhNames[id] = zh;
            changed = true;
          }
        });
        if (changed) render();
      });
    }
  };

  render();
}

function renderRevealOverlay(
  side: PlayerId,
  ids: SpeciesId[],
  index: number,
  catalog: Catalog,
  zhNames: Record<number, string>,
): string {
  const id = ids[index]!;
  const name = speciesDisplayName(catalog, id, zhNames);
  const src = escapeHtml(officialArtworkUrl(id));
  const n = index + 1;
  const who = playerDisplayName(side);
  const rec = catalog.get(id);
  const tier: DraftRevealTier = draftRevealTier(rec);
  const tierClass = `draft-reveal-overlay--${tier}`;
  const tag =
    tier === "legendary"
      ? '<p class="draft-reveal-tag draft-reveal-tag--legendary">★ 传说</p>'
      : tier === "mythical"
        ? '<p class="draft-reveal-tag draft-reveal-tag--mythical">✦ 幻兽</p>'
        : "";
  const hint =
    tier === "legendary"
      ? "传说之力共鸣中…"
      : tier === "mythical"
        ? "幻兽的气息弥漫…"
        : "正在翻开下一张…";
  return `
    <div class="draft-reveal-overlay ${tierClass}" role="dialog" aria-modal="true" aria-label="抽卡展示">
      <div class="draft-reveal-fx" aria-hidden="true"></div>
      <div class="draft-reveal-card">
        <p class="draft-reveal-step">第 ${n} / 6 张 · ${who}</p>
        ${tag}
        <img class="draft-reveal-art" src="${src}" alt="" width="200" height="200" decoding="async" />
        <h2 class="draft-reveal-name">${escapeHtml(name)}</h2>
        <p class="draft-reveal-hint">${escapeHtml(hint)}</p>
      </div>
    </div>`;
}

function renderTeamSlots(
  ids: SpeciesId[] | null,
  catalog: Catalog,
  zhNames: Record<number, string>,
): string {
  const slots = Array.from({ length: 6 }, (_, i) => {
    const id = ids?.[i];
    if (id === undefined) {
      return `<div class="card slot empty" aria-label="空位 ${i + 1}"><span class="slot-q">?</span></div>`;
    }
    const name = speciesDisplayName(catalog, id, zhNames);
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
