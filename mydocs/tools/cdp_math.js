// Verify that the lazy KaTeX loader actually renders formulas.
// Usage: node tools/cdp_math.js <url>
const url = process.argv[2];
const res = await fetch("http://127.0.0.1:9222/json/new?" + encodeURIComponent("about:blank"), { method: "PUT" });
const target = await res.json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const msgId = ++id;
    pending.set(msgId, resolve);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result);
    pending.delete(msg.id);
  }
};
await send("Page.enable");
await send("Page.bringToFront");
await send("Page.navigate", { url });
await new Promise((r) => setTimeout(r, 7000));
const out = await send("Runtime.evaluate", {
  expression: `JSON.stringify({
    katexNodes: document.querySelectorAll('.katex').length,
    arithmatex: document.querySelectorAll('.arithmatex').length,
    katexCss: [...document.styleSheets].some(s => (s.href||'').includes('katex')),
    katexScript: [...document.scripts].some(s => (s.src||'').includes('katex.min.js')),
    errors: [...document.querySelectorAll('.katex-error')].length,
  })`,
  returnByValue: true,
});
console.log(out.result.value);
ws.close();
