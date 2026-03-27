/** 招式按钮上的属性样式类（与 style.css 中 `.move-type--*` 对应）。 */
export function moveTypeCssClass(type: string): string {
  const t = type.trim().toLowerCase().replace(/[^a-z]/g, "");
  return `move-type--${t || "normal"}`;
}

export function isStabMove(moveType: string, speciesTypes: readonly string[] | undefined): boolean {
  if (!speciesTypes?.length) return false;
  const m = moveType.trim().toLowerCase();
  return speciesTypes.some((s) => s.trim().toLowerCase() === m);
}
