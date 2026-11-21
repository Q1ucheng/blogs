// Tiny CDP screenshot helper.
// Usage: node tools/cdp_shot.js <url> <width> <height> <out.png> [light|dark] [full]
const [, , url, w, h, out, scheme = "light", full = "viewport"] = process.argv;
const width = Number(w || 1280);
const height = Number(h || 900);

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

await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-color-scheme", value: scheme }],
});
// Material remembers the last palette in localStorage; clear it so the
// emulated colour scheme actually takes effect.
await send("Storage.clearDataForOrigin", {
  origin: new URL(url).origin,
  storageTypes: "local_storage",
});
await send("Page.enable");
await send("Page.bringToFront");
await send("Page.navigate", { url });
await new Promise((r) => setTimeout(r, 4000));

const params = { format: "png", captureBeyondViewport: full === "full" };
if (full === "full") {
  const { cssContentSize } = await send("Page.getLayoutMetrics");
  params.clip = { x: 0, y: 0, width: cssContentSize.width, height: Math.min(cssContentSize.height, 8000), scale: 1 };
}
const shot = await send("Page.captureScreenshot", params);
const fs = await import("node:fs");
fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("saved", out);
ws.close();
