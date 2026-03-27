/**
 * S0：检查本地物种缓存是否可被加载（与线框：失败则非空提示 + 重试）。
 */
export function mountBoot(root: HTMLElement): void {
  const renderLoading = () => {
    root.innerHTML = `
      <section class="boot" aria-busy="true">
        <h1>启动</h1>
        <p class="meta">正在检查物种缓存（第 1～3 世代）…</p>
      </section>`;
  };

  const tryLoad = async () => {
    renderLoading();
    try {
      const res = await fetch("/data/rpg/species.json", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`无法读取物种表（HTTP ${res.status}）`);
      }
      const data: unknown = await res.json();
      const count =
        data !== null &&
        typeof data === "object" &&
        "species" in data &&
        Array.isArray((data as { species: unknown }).species)
          ? (data as { species: unknown[] }).species.length
          : 0;
      root.innerHTML = `
        <section class="boot ok" aria-live="polite">
          <h1>物种缓存已就绪</h1>
          <p class="meta">已加载 <strong>${count}</strong> 条物种记录。下一步：组队（S1）。</p>
        </section>`;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      root.innerHTML = `
        <section class="boot err" role="alert">
          <h1>无法加载物种缓存</h1>
          <p class="msg">${escapeHtml(msg)}</p>
          <p class="meta">请确认已在项目根运行 <code>npm run sync:species</code> 生成 <code>data/rpg/species.json</code>，然后重试。</p>
          <button type="button" data-retry>重试</button>
        </section>`;
      root.querySelector("[data-retry]")?.addEventListener("click", () => {
        void tryLoad();
      });
    }
  };

  void tryLoad();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
