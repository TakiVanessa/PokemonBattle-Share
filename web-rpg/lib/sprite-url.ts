/** 与 PokeAPI / pok 演示一致的公开 CDN 立绘（运行时加载，不入库）。 */
export function officialArtworkUrl(speciesId: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${speciesId}.png`;
}
