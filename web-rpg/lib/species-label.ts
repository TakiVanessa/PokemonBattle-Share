import type { Catalog, SpeciesId } from "engine-rpg/types.js";

/** 界面展示用物种名：优先本地缓存 `name_zh`，其次异步拉取写入的 `zhOverride`。 */
export function speciesDisplayName(
  catalog: Catalog,
  id: SpeciesId,
  zhOverride?: Readonly<Partial<Record<SpeciesId, string>>>,
): string {
  const rec = catalog.get(id);
  const fromApi = zhOverride?.[id];
  if (fromApi) return fromApi;
  if (rec?.name_zh) return rec.name_zh;
  if (rec?.name_key) return rec.name_key;
  return `#${id}`;
}
