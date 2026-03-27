import {
  applyTurn,
  initBattle,
  speedOrderFirst,
  type BattlePokemon,
  type PlayerId,
  type RpgBattleState,
} from "engine-rpg/battle.js";
import { effectiveSpeed } from "engine-rpg/balance.js";
import type { Catalog, SpeciesId, SpeciesStats } from "engine-rpg/types.js";

import type { DraftTeams } from "./draft.js";
import { officialArtworkUrl } from "../lib/sprite-url.js";

function speciesLabel(catalog: Catalog, id: SpeciesId): string {
  const rec = catalog.get(id);
  return rec?.name_key ?? `#${id}`;
}

function teamRows(
  ids: readonly SpeciesId[],
  catalog: Catalog,
): { speciesId: SpeciesId; stats: SpeciesStats }[] {
  return ids.map((speciesId) => {
    const rec = catalog.get(speciesId);
    if (!rec) {
      throw new Error(`species ${speciesId} not in catalog`);
    }
    return { speciesId, stats: rec.stats };
  });
}

function firstStrikeLabel(a0: BattlePokemon, a1: BattlePokemon): string {
  const s0 = effectiveSpeed(a0.stats);
  const s1 = effectiveSpeed(a1.stats);
  const first = speedOrderFirst(a0, a1);
  if (s0 === s1) {
    return `本回合先手：${first}（同速，${first} 先出手）`;
  }
  return `本回合先手：${first}（速度较高）`;
}

function hpPercent(m: BattlePokemon): number {
  if (m.maxHp <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((100 * m.currentHp) / m.maxHp)));
}

function hpFillClass(m: BattlePokemon): string {
  const p = hpPercent(m);
  if (p <= 20) return "critical";
  if (p <= 50) return "low";
  return "";
}

function pokePanel(side: "P0" | "P1", a: BattlePokemon, catalog: Catalog, bench: number): string {
  const opp = side === "P1" ? "is-opponent" : "is-self";
  const art = escapeHtml(officialArtworkUrl(a.speciesId));
  const name = escapeHtml(speciesLabel(catalog, a.speciesId));
  const hp = hpPercent(a);
  const hpCls = hpFillClass(a);
  return `
    <div class="battle-side ${opp}" data-player="${side}">
      <h2>${side}</h2>
      <div class="poke-display">
        <div class="poke-sprite-wrap">
          <img class="poke-sprite" src="${art}" alt="" width="96" height="96" loading="lazy" decoding="async" />
        </div>
        <p class="poke-name">${name}</p>
        <div class="hpbar" role="img" aria-label="HP ${a.currentHp} / ${a.maxHp}">
          <div class="hpbar-fill ${hpCls}" style="width:${hp}%"></div>
        </div>
        <p class="hp-text">${a.currentHp} / ${a.maxHp}</p>
        <p class="bench-hint">待命：${bench}</p>
      </div>
    </div>`;
}

/**
 * S2：1v1 对战 — 热座轮流选招，结算由引擎 applyTurn。
 */
export function mountBattle(
  root: HTMLElement,
  catalog: Catalog,
  teams: DraftTeams,
  onBattleEnd: (winner: PlayerId) => void,
): void {
  const p0Team = teamRows(teams.p0, catalog);
  const p1Team = teamRows(teams.p1, catalog);
  let state: RpgBattleState = initBattle(p0Team, p1Team);

  type PickPhase = "p0" | "p1";
  let phase: PickPhase = "p0";
  let p0Idx: number | null = null;

  const render = () => {
    const a0 = state.p0.active;
    const a1 = state.p1.active;
    if (state.winner !== null) {
      onBattleEnd(state.winner);
      return;
    }
    if (!a0 || !a1) {
      root.innerHTML = `<section class="battle err panel" role="alert"><p>场上缺少活跃宝可梦</p></section>`;
      return;
    }

    const fs = firstStrikeLabel(a0, a1);
    const p0Bench = state.p0.bench.length;
    const p1Bench = state.p1.bench.length;

    const p0Moves = a0.moves.map((m, i) => {
      const disabled = phase !== "p0" ? "disabled" : "";
      return `<button type="button" class="move-btn" data-side="p0" data-idx="${i}" ${disabled}><span class="move-line">技能 ${i + 1}</span><span class="move-pow">威力 ${m.power}</span></button>`;
    });
    const p1Moves = a1.moves.map((m, i) => {
      const disabled = phase !== "p1" ? "disabled" : "";
      return `<button type="button" class="move-btn" data-side="p1" data-idx="${i}" ${disabled}><span class="move-line">技能 ${i + 1}</span><span class="move-pow">威力 ${m.power}</span></button>`;
    });

    const turnHint =
      phase === "p0"
        ? "当前操作：请选择 P0 的招式"
        : "当前操作：请选择 P1 的招式";

    root.innerHTML = `
      <section class="battle" aria-labelledby="battle-title">
        <header class="panel battle-header">
          <h1 id="battle-title">⚔️ 对战</h1>
          <p class="battle-meta" aria-live="polite">${escapeHtml(fs)}</p>
          <p class="battle-turn" aria-live="polite"><strong>${escapeHtml(turnHint)}</strong></p>
        </header>
        <div class="panel battle-arena">
          ${pokePanel("P1", a1, catalog, p1Bench)}
          <div class="battle-vs" aria-hidden="true">VS</div>
          ${pokePanel("P0", a0, catalog, p0Bench)}
        </div>
        <div class="panel move-command">
          <div class="move-column">
            <h3>P0 技能</h3>
            <div class="move-grid">${p0Moves.join("")}</div>
          </div>
          <div class="move-column">
            <h3>P1 技能</h3>
            <div class="move-grid">${p1Moves.join("")}</div>
          </div>
        </div>
      </section>`;

    root.querySelectorAll('[data-side="p0"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        if (phase !== "p0") return;
        const idx = Number((btn as HTMLElement).dataset.idx);
        if (!Number.isInteger(idx) || idx < 0 || idx > 3) return;
        p0Idx = idx;
        phase = "p1";
        render();
      });
    });
    root.querySelectorAll('[data-side="p1"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        if (phase !== "p1" || p0Idx === null) return;
        const idx = Number((btn as HTMLElement).dataset.idx);
        if (!Number.isInteger(idx) || idx < 0 || idx > 3) return;
        const r = applyTurn(state, { p0MoveIndex: p0Idx, p1MoveIndex: idx });
        if (!r.ok) {
          root.insertAdjacentHTML(
            "beforeend",
            `<p class="battle-err" role="alert">${escapeHtml(r.error)}</p>`,
          );
          return;
        }
        state = r.state;
        phase = "p0";
        p0Idx = null;
        render();
      });
    });
  };

  render();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
