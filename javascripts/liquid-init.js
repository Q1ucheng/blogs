/* @ybouane/liquidglass 1.0.3: initialize small, isolated decorative surfaces. */
const preference = matchMedia('(prefers-reduced-transparency: reduce)');
let modulePromise;
const instances = new Map();
async function start(host) {
  if (!host || instances.has(host) || preference.matches) return;
  instances.set(host, null);
  try {
    modulePromise ||= import('./vendor/liquidglass-1.0.3.js');
    const { LiquidGlass } = await modulePromise;
    if (preference.matches || !host.isConnected) { instances.delete(host); return; }
    const surface = host.querySelector('.liquid-surface');
    const sidebar = host.classList.contains('liquid-host--sidebar');
    const instance = await LiquidGlass.init({root: host, glassElements: [surface], defaults: {
      cornerRadius: sidebar ? 20 : host.clientHeight / 2, zRadius: sidebar ? 18 : 28,
      refraction: .45, blurAmount: .12, chromAberration: .015,
      edgeHighlight: .025, specular: .12, fresnel: .5, shadowOpacity: 0
    }});
    if (preference.matches || !host.isConnected) { instance.destroy(); instances.delete(host); return; }
    instances.set(host, instance); host.classList.add('ready');
  } catch (error) {
    instances.delete(host); host.classList.remove('ready');
    console.warn('Liquid glass unavailable; using CSS fallback.', error);
  }
}
const search = document.querySelector('.liquid-host--search');
const sidebar = document.querySelector('.sidebar');
const sidebarHost = document.querySelector('.liquid-host--sidebar');
if (search) start(search);
if (sidebar && sidebarHost) {
  const observer = new MutationObserver(() => { if (sidebar.classList.contains('open')) start(sidebarHost); });
  observer.observe(sidebar, {attributes:true, attributeFilter:['class']});
}
preference.addEventListener('change', () => {
  if (preference.matches) {
    instances.forEach((instance, host) => { if (instance) instance.destroy(); host.classList.remove('ready'); });
    instances.clear();
  } else { if (search) start(search); if (sidebar?.classList.contains('open')) start(sidebarHost); }
});

// Theme changes alter the local scene without changing its DOM.
let themeTimer;
new MutationObserver(() => {
  clearTimeout(themeTimer);
  themeTimer = setTimeout(() => instances.forEach((instance, host) => {
    if (instance) instance.markChanged(host.querySelector('.liquid-scene'));
  }), 400);
}).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
