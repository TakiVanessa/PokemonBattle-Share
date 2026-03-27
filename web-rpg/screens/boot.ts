/**
 * S0：数据加载失败时的非空提示 + 重试（与线框一致）。
 */
export function mountBootFetchError(
  root: HTMLElement,
  message: string,
  onRetry: () => void,
): void {
  root.innerHTML = `
    <section class="boot err panel" role="alert">
      <h1>无法加载物种缓存</h1>
      <p class="msg">${escapeHtml(message)}</p>
      <p class="meta">请确认已在项目根运行 <code>npm run sync:species</code> 生成 <code>data/rpg/species.json</code>，然后重试。</p>
      <button type="button" class="btn btn-primary" data-retry>重试</button>
    </section>`;
  root.querySelector("[data-retry]")?.addEventListener("click", () => {
    onRetry();
  });
}

export function mountBootLoading(root: HTMLElement): void {
  root.innerHTML = `
    <section class="boot panel" aria-busy="true">
      <h1>启动</h1>
      <p class="meta">正在检查物种缓存（第 1～3 世代）…</p>
    </section>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
