/* KaTeX, loaded only on pages that actually contain formulas.
 *
 * Previously katex.css + katex.js + auto-render.js (≈330 KB) were requested on
 * every single page, even though only a handful of notes contain math. Here the
 * three assets are injected on demand, and re-injected after an instant
 * navigation if the new page needs them.
 */
(() => {
  const BASE = "https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.7/";
  let loading = null;

  const loadStyle = (href) =>
    new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    });

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });

  const ensure = () =>
    (loading ||= Promise.all([
      loadStyle(`${BASE}katex.min.css`),
      loadScript(`${BASE}katex.min.js`).then(() =>
        loadScript(`${BASE}contrib/auto-render.min.js`)
      ),
    ]));

  const render = (body) => {
    if (!body || !body.querySelector(".arithmatex")) return;
    ensure()
      .then(() => {
        if (typeof window.renderMathInElement !== "function") return;
        window.renderMathInElement(body, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "\\(", right: "\\)", display: false },
            { left: "$", right: "$", display: false },
          ],
          throwOnError: false,
          ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
        });
      })
      .catch(() => {
        /* Offline or blocked CDN: leave the formulas untouched. */
      });
  };

  if (window.document$) {
    window.document$.subscribe(({ body }) => render(body));
  } else {
    document.addEventListener("DOMContentLoaded", () => render(document.body));
  }
})();
