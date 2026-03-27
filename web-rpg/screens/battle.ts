import {
  applyTurn,
  initBattle,
  speedOrderFirst,
  type BattlePokemon,
  type PlayerId,
  type RpgBattleState,
} from "engine-rpg/battle.js";
import { DEFAULT_BATTLE_LEVEL, effectiveSpeed, statsAtLevel } from "engine-rpg/balance.js";
import type { Catalog, SpeciesId, SpeciesStats } from "engine-rpg/types.js";
import type { MovePlaceholder } from "engine-rpg/move-pool.js";

import type { DraftTeams } from "./draft.js";
import { officialArtworkUrl } from "../lib/sprite-url.js";
import { playerDisplayName } from "../lib/player-label.js";
import { speciesDisplayName } from "../lib/species-label.js";
import { translateEngineError } from "../lib/ui-errors.js";
import { isStabMove, moveTypeCssClass } from "../lib/move-type-class.js";
import { fetchSpeciesNameZh } from "../lib/species-name-zh.js";
import { fetchFourLevelUpMoves } from "../lib/pokeapi-learnset.js";
import { typeLabelZh } from "../lib/type-label-zh.js";
import { draftRevealTier } from "../lib/species-draft-tier.js";

async function buildTeamEntries(
  ids: readonly SpeciesId[],
  catalog: Catalog,
  sideTag: number,
): Promise<
  {
    speciesId: SpeciesId;
    stats: SpeciesStats;
    types: readonly string[];
    moves: readonly MovePlaceholder[];
  }[]
> {
  return Promise.all(
    ids.map(async (speciesId, slot) => {
      const rec = catalog.get(speciesId);
      if (!rec) {
        throw new Error(`species ${speciesId} not in catalog`);
      }
      const stats = statsAtLevel(rec.stats, DEFAULT_BATTLE_LEVEL);
      const types = rec.types?.length ? rec.types : (["normal"] as const);
      const seed = speciesId * 31 + (sideTag * 6 + slot) * 17;
      const moves = await fetchFourLevelUpMoves(speciesId, seed, types);
      return { speciesId, stats, types, moves };
    }),
  );
}

function firstStrikeLabel(a0: BattlePokemon, a1: BattlePokemon): string {
  const s0 = effectiveSpeed(a0.stats);
  const s1 = effectiveSpeed(a1.stats);
  const first = speedOrderFirst(a0, a1);
  const who = playerDisplayName(first);
  if (s0 === s1) {
    return `本回合先手：${who}（同速，${who} 先出手）`;
  }
  return `本回合先手：${who}（速度较高）`;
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

function pokePanel(
  side: "P0" | "P1",
  a: BattlePokemon,
  catalog: Catalog,
  bench: number,
  zhNames: Record<number, string>,
  battleLevel: number,
): string {
  const opp = side === "P1" ? "is-opponent" : "is-self";
  const art = escapeHtml(officialArtworkUrl(a.speciesId));
  const name = escapeHtml(speciesDisplayName(catalog, a.speciesId, zhNames));
  const hp = hpPercent(a);
  const hpCls = hpFillClass(a);
  const types = a.types.length ? a.types : (catalog.get(a.speciesId)?.types ?? []);
  const typeChips = types
    .map((t) => {
      const tc = moveTypeCssClass(t);
      return `<span class="poke-type-chip ${tc}">${escapeHtml(typeLabelZh(t))}</span>`;
    })
    .join("");
  const tier = draftRevealTier(catalog.get(a.speciesId));
  const tierClass =
    tier === "legendary"
      ? " battle-side--legendary"
      : tier === "mythical"
        ? " battle-side--mythical"
        : "";
  const rarityTag =
    tier === "legendary"
      ? '<p class="poke-rarity-tag poke-rarity-tag--legendary" aria-hidden="true">★ 传说</p>'
      : tier === "mythical"
        ? '<p class="poke-rarity-tag poke-rarity-tag--mythical" aria-hidden="true">✦ 幻兽</p>'
        : "";
  return `
    <div class="battle-side ${opp}${tierClass}" data-player="${side}">
      <h2>${playerDisplayName(side)}</h2>
      ${rarityTag}
      <div class="poke-display">
        <p class="poke-level">Lv.${battleLevel} · 能力按该等级计算</p>
        <div class="poke-type-row">${typeChips}</div>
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
 * S2：1v1 对战 — 热座轮流选招；能力值为 {@link DEFAULT_BATTLE_LEVEL} 级；招式来自 PokeAPI 升级可学池随机 4 个。
 */
export function mountBattle(
  root: HTMLElement,
  catalog: Catalog,
  teams: DraftTeams,
  onBattleEnd: (winner: PlayerId) => void,
): void {
  let state: RpgBattleState | null = null;
  type PickPhase = "p0" | "p1";
  let phase: PickPhase = "p0";
  let p0Idx: number | null = null;
  const zhNames: Record<number, string> = {};

  const collectBattleSpeciesIds = (s: RpgBattleState): SpeciesId[] => {
    const set = new Set<SpeciesId>();
    const add = (m: BattlePokemon | null) => {
      if (m) set.add(m.speciesId);
    };
    add(s.p0.active);
    add(s.p1.active);
    for (const m of s.p0.bench) set.add(m.speciesId);
    for (const m of s.p1.bench) set.add(m.speciesId);
    return [...set];
  };

  const render = () => {
    if (state === null) return;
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

    const t0 = a0.types.length ? a0.types : (catalog.get(a0.speciesId)?.types ?? []);
    const t1 = a1.types.length ? a1.types : (catalog.get(a1.speciesId)?.types ?? []);

    const p0Moves = a0.moves.map((m, i) => {
      const disabled = phase !== "p0" ? "disabled" : "";
      const line = escapeHtml(m.name_zh);
      const tc = moveTypeCssClass(m.type);
      const stab = isStabMove(m.type, t0);
      const stabHtml = stab
        ? `<span class="move-stab-badge" title="本系加成">本系</span>`
        : "";
      return `<button type="button" class="move-btn ${tc}" data-side="p0" data-idx="${i}" ${disabled}><span class="move-line-row"><span class="move-line">${line}</span>${stabHtml}</span><span class="move-pow">威力 ${m.power}</span></button>`;
    });
    const p1Moves = a1.moves.map((m, i) => {
      const disabled = phase !== "p1" ? "disabled" : "";
      const line = escapeHtml(m.name_zh);
      const tc = moveTypeCssClass(m.type);
      const stab = isStabMove(m.type, t1);
      const stabHtml = stab
        ? `<span class="move-stab-badge" title="本系加成">本系</span>`
        : "";
      return `<button type="button" class="move-btn ${tc}" data-side="p1" data-idx="${i}" ${disabled}><span class="move-line-row"><span class="move-line">${line}</span>${stabHtml}</span><span class="move-pow">威力 ${m.power}</span></button>`;
    });

    const turnHint =
      phase === "p0"
        ? "当前操作：请选择玩家一的招式"
        : "当前操作：请选择玩家二的招式";

    root.innerHTML = `
      <section class="battle" aria-labelledby="battle-title">
        <header class="panel battle-header">
          <h1 id="battle-title">⚔️ 对战</h1>
          <p class="battle-meta" aria-live="polite">${escapeHtml(fs)}</p>
          <p class="battle-turn" aria-live="polite"><strong>${escapeHtml(turnHint)}</strong></p>
        </header>
        <div class="panel battle-arena">
          ${pokePanel("P0", a0, catalog, p0Bench, zhNames, DEFAULT_BATTLE_LEVEL)}
          <div class="battle-vs" aria-hidden="true">对阵</div>
          ${pokePanel("P1", a1, catalog, p1Bench, zhNames, DEFAULT_BATTLE_LEVEL)}
        </div>
        <div class="panel move-command">
          <div class="move-column">
            <h3>玩家一 · 招式</h3>
            <p class="move-pool-hint">在「升级 1～100 级」可学招式中随机 4 个（PokeAPI）</p>
            <div class="move-grid">${p0Moves.join("")}</div>
          </div>
          <div class="move-column">
            <h3>玩家二 · 招式</h3>
            <p class="move-pool-hint">在「升级 1～100 级」可学招式中随机 4 个（PokeAPI）</p>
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
        const r = applyTurn(state!, { p0MoveIndex: p0Idx, p1MoveIndex: idx });
        if (!r.ok) {
          root.insertAdjacentHTML(
            "beforeend",
            `<p class="battle-err" role="alert">${escapeHtml(translateEngineError(r.error))}</p>`,
          );
          return;
        }
        state = r.state;
        phase = "p0";
        p0Idx = null;
        render();
      });
    });

    const needZh = collectBattleSpeciesIds(state).filter((id) => {
      if (catalog.get(id)?.name_zh) return false;
      if (zhNames[id]) return false;
      return true;
    });
    if (needZh.length > 0) {
      void Promise.all(needZh.map((id) => fetchSpeciesNameZh(id))).then((names) => {
        let changed = false;
        needZh.forEach((id, i) => {
          const zh = names[i];
          if (zh && zhNames[id] !== zh) {
            zhNames[id] = zh;
            changed = true;
          }
        });
        if (changed) render();
      });
    }
  };

  void (async () => {
    root.innerHTML = `
      <section class="battle panel battle-loading" aria-busy="true">
        <p class="battle-loading-msg">正在从 PokeAPI 加载中文名与每只宝可梦的升级招式…</p>
        <p class="battle-loading-sub">能力值按 <strong>Lv.${DEFAULT_BATTLE_LEVEL}</strong> 计算（第三世代公式，无努力/个体值）</p>
      </section>`;
    try {
      const allIds = [...new Set([...teams.p0, ...teams.p1])];
      await Promise.all(
        allIds.map(async (id) => {
          if (catalog.get(id)?.name_zh) return;
          const zh = await fetchSpeciesNameZh(id);
          if (zh) zhNames[id] = zh;
        }),
      );
      const p0Team = await buildTeamEntries(teams.p0, catalog, 0);
      const p1Team = await buildTeamEntries(teams.p1, catalog, 1);
      state = initBattle(p0Team, p1Team);
      render();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      root.innerHTML = `<section class="battle err panel" role="alert"><p>对战准备失败</p><p class="battle-err">${escapeHtml(msg)}</p></section>`;
    }
  })();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
