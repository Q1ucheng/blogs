/* WebGL glass samples the actual hero background, a sibling of the search button. */
// Keep the settings module version aligned with this entry point.
const configVersion = new URL(import.meta.url).searchParams.get('v') || '';
const { GLASS } = await import('./glass-config.js?v=' + encodeURIComponent(configVersion));
const mobile = matchMedia('(max-width: 600px)');
const preference = matchMedia('(prefers-reduced-transparency: reduce)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.querySelector('.hero');
const button = root?.querySelector('.search-launch');
const scene = root?.querySelector('.hero-scene');
let instance, pending = false, refreshTimer, generation = 0;
function stop() {
  generation++;
  clearInterval(refreshTimer); refreshTimer = null;
  button?.classList.remove('webgl-ready');
  if (instance) { instance.destroy(); instance = null; }
}
async function start() {
  if (!root || !button || !scene || pending || instance) return;
  if ((preference.matches || mobile.matches)) { button.classList.add('glass-revealed'); return; }
  pending = true;
  const current = ++generation;
  try {
    const { LiquidGlass } = await import('./vendor/liquidglass-cached.js');
    if ((preference.matches || mobile.matches) || current !== generation) return;
    const glass = await LiquidGlass.init({root, glassElements:[button], defaults:GLASS.search});
    if ((preference.matches || mobile.matches) || current !== generation) { glass.destroy(); return; }
    instance = glass;
    button.classList.remove('liquid-refractive');
    button.classList.add('webgl-ready');
    requestAnimationFrame(() => requestAnimationFrame(() => button.classList.add('glass-revealed')));
    scene.addEventListener('load', () => instance?.markChanged(scene));

  } catch (error) {
    button?.classList.add('glass-revealed');
    console.warn('Liquid glass unavailable; using CSS fallback.', error);
  } finally { pending = false; }
}
preference.addEventListener('change', () => { if ((preference.matches || mobile.matches)) stop(); else start(); });
motion.addEventListener('change', () => { stop(); start(); });
new MutationObserver(() => { if (instance) setTimeout(() => instance?.markChanged(scene), 400); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
start();
const layout = document.querySelector('.layout');
// The modal is a direct child of the layout root. Keep the native dialog and
// its focus handling; the library only draws its material.
const dialog = document.querySelector('.search-dialog');
let dialogGlass, dialogPending = false, dialogGeneration = 0;
async function startDialog() {
  if (!dialog || !layout || (preference.matches || mobile.matches) || dialogPending || dialogGlass || !dialog.open) return;
  dialogPending = true; const current = ++dialogGeneration;
  try {
    const { LiquidGlass } = await import('./vendor/liquidglass-cached.js');
    if (!dialog.open || current !== dialogGeneration) return;
    const glass = await LiquidGlass.init({root:layout, glassElements:[dialog], defaults:GLASS.dialog});
    if (!dialog.open || current !== dialogGeneration) { glass.destroy(); return; }
    dialogGlass = glass; dialog.classList.add('webgl-dialog-ready');
  } catch (error) { console.warn('Dialog glass unavailable; using solid fallback.', error); }
  finally { dialogPending = false; }
}
function stopDialog() { dialogGeneration++; dialog?.classList.remove('webgl-dialog-ready'); if (dialogGlass) {dialogGlass.destroy(); dialogGlass = null;} }
let dialogReadyPromise;
window.prepareSearchGlass = () => {
  if (!dialogReadyPromise) dialogReadyPromise = startDialog().finally(() => { dialogReadyPromise = null; });
  return dialogReadyPromise;
};
dialog?.addEventListener('close', stopDialog);
preference.addEventListener('change', () => { if ((preference.matches || mobile.matches)) stopDialog(); else if (dialog?.open) startDialog(); });

// When the wallpaper changes, direct image sampling is redrawn by the library.
window.refreshLiveGlass = () => { if (scene) instance?.markChanged(scene); };
window.waitForSearchGlass = async () => {
  if (!button || mobile.matches || preference.matches) return;
  const deadline = Date.now() + 5000;
  while (pending && !instance && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50));
  if (instance && scene) instance.markChanged(scene);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};
mobile.addEventListener('change', () => {
  if (mobile.matches) { stop(); stopDialog(); button?.classList.add('glass-revealed'); }
  else { start(); if (dialog?.open) startDialog(); }
});
