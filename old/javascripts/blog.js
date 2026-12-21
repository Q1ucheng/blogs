/* Small progressive enhancements for the blog.
 *
 * 1. Adds an estimated reading time under the page title.
 * 2. Click an image to open the full-resolution version in a new tab.
 *
 * Everything is registered through Material's `document$` observable, so it
 * keeps working with instant navigation (no full page reloads).
 */
(() => {
  const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;

  const readingTime = (article) => {
    const text = article.textContent || "";
    const cjk = (text.match(CJK) || []).length;
    const words = text.replace(CJK, " ").trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(cjk / 350 + words / 200));
    return { minutes, chars: cjk + words };
  };

  const decorate = (body) => {
    const article = body && body.querySelector(".md-typeset");
    if (!article) return;

    // --- reading time -----------------------------------------------------
    const heading = article.querySelector("h1");
    if (heading && !article.querySelector(".post-meta") && article.querySelectorAll("h2, h3").length > 0) {
      const { minutes, chars } = readingTime(article);
      const meta = document.createElement("p");
      meta.className = "post-meta";
      meta.innerHTML =
        `<span>约 ${minutes} 分钟</span>` +
        `<span>${chars.toLocaleString("zh-CN")} 字</span>`;
      heading.insertAdjacentElement("afterend", meta);
    }

    // --- click to enlarge -------------------------------------------------
    article.querySelectorAll("img").forEach((img) => {
      if (img.closest("a")) return;
      img.classList.add("md-zoom");
      img.title = img.title || "点击查看原图";
    });
  };

  if (window.document$) {
    window.document$.subscribe(({ body }) => decorate(body));
  } else {
    document.addEventListener("DOMContentLoaded", () => decorate(document.body));
  }

  // Delegated so it survives instant navigation.
  document.addEventListener("click", (event) => {
    const img = event.target.closest && event.target.closest(".md-typeset img.md-zoom");
    if (!img) return;
    event.preventDefault();
    window.open(img.currentSrc || img.src, "_blank", "noopener");
  });
})();
