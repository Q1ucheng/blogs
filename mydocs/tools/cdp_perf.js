// Measure real network cost of a page (requests + transferred bytes).
// Usage: node tools/cdp_perf.js <url> [label]
const url = process.argv[2];
const label = process.argv[3] || url;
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

const resources = new Map();
let loaded = false;
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result);
    pending.delete(msg.id);
    return;
  }
  if (msg.method === "Network.responseReceived") {
    const { requestId, response, type } = msg.params;
    resources.set(requestId, {
      url: response.url,
      type,
      mime: response.mimeType,
      bytes: response.encodedDataLength || 0,
    });
  }
  if (msg.method === "Network.loadingFinished") {
    const entry = resources.get(msg.params.requestId);
    if (entry) entry.bytes = msg.params.encodedDataLength;
  }
  if (msg.method === "Page.loadEventFired") loaded = true;
};

await send("Page.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.bringToFront");
await send("Page.navigate", { url });
for (let i = 0; i < 50 && !loaded; i++) await new Promise((r) => setTimeout(r, 200));
await new Promise((r) => setTimeout(r, 3500));

const nav = await send("Runtime.evaluate", {
  expression: `(() => { const n = performance.getEntriesByType('navigation')[0]; return JSON.stringify({ dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: Math.round((performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime || 0), requests: performance.getEntriesByType('resource').length }); })()`,
  returnByValue: true,
});

const list = [...resources.values()].filter((r) => r.mime !== "text/html" || r.bytes > 100);
const total = list.reduce((a, r) => a + r.bytes, 0) + 50000; // approx HTML
const byType = {};
for (const r of list) {
  const k = r.mime.split("/")[0].replace("application", "script/css");
  byType[k] = (byType[k] || 0) + r.bytes;
}
const fmt = (n) => (n / 1024).toFixed(0) + " KB";
console.log(`\n=== ${label} ===`);
console.log("resource requests:", list.length, "| transferred:", fmt(total));
console.log("timing:", nav.result.value);
console.log(
  "by type:",
  Object.entries(byType)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${fmt(v)}`)
    .join(", ")
);
console.log(
  "top:",
  list
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 8)
    .map((r) => `${r.url.split("/").pop().slice(0, 40)}=${fmt(r.bytes)}`)
    .join(", ")
);
ws.close();
