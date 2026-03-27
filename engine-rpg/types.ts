/** PokeAPI 全国图鉴物种 id（与缓存表主键一致）。 */
export type SpeciesId = number;

export interface SpeciesStats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

/** 物种目录中单条记录（与同步脚本输出 schema 对齐的最小子集）。 */
export interface SpeciesRecord {
  id: SpeciesId;
  generation: number;
  stats: SpeciesStats;
  /** 展示用键；对战逻辑可不依赖。 */
  name_key?: string;
}

/** 根对象：本地缓存快照。 */
export interface SpeciesCatalogFile {
  schema_version: number;
  species: SpeciesRecord[];
}

export interface Catalog {
  get(id: SpeciesId): SpeciesRecord | undefined;
  /** 返回允许世代内的全部 `species_id`（去重、按 id 升序）。 */
  allIdsInGenerations(generations: readonly number[]): SpeciesId[];
}
