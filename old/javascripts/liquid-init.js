/* WebGL glass samples the actual hero background, a sibling of the search button. */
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
  if (!root || !button || !scene || preference.matches || pending || instance) return;
  pending = true;
  const current = ++generation;
  try {
    const { LiquidGlass } = await import('./vendor/liquidglass-1.0.3.js');
    if (preference.matches || current !== generation) return;
    const glass = await LiquidGlass.init({root, glassElements:[button], defaults:{
      cornerRadius:28,blurAmount:.3,button:true
    }});
    if (preference.matches || current !== generation) { glass.destroy(); return; }
    instance = glass;
    button.classList.remove('liquid-refractive');
    button.classList.add('webgl-ready');
    if (!motion.matches) refreshTimer = setInterval(() => { if (!document.hidden) instance?.markChanged(scene); }, 750);

  } catch (error) {
    console.warn('Liquid glass unavailable; using CSS fallback.', error);
  } finally { pending = false; }
}
preference.addEventListener('change', () => { if (preference.matches) stop(); else start(); });
motion.addEventListener('change', () => { stop(); start(); });
new MutationObserver(() => { if (instance) setTimeout(() => instance?.markChanged(scene), 400); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
start();
// Use the repository's glass renderer for the navigation when its background
// is reasonably sized; the CSS panel remains available for long articles.
const sidebar = document.querySelector('.sidebar');
const layout = document.querySelector('.layout');
let sidebarGlass, sidebarPending = false, sidebarGeneration = 0;
async function startSidebar() {
  if (!sidebar || !layout || preference.matches || sidebarPending || sidebarGlass || layout.scrollHeight > 3000) return;
  sidebarPending = true;
  const current = ++sidebarGeneration;
  try {
    const {LiquidGlass} = await import('./vendor/liquidglass-1.0.3.js');
    if (current !== sidebarGeneration || !sidebar.classList.contains('open')) return;
    const glass = await LiquidGlass.init({root:layout, glassElements:[sidebar], defaults:{cornerRadius:20,blurAmount:.3,refraction:.69,shadowOpacity:.3}});
    if (current !== sidebarGeneration || !sidebar.classList.contains('open')) { glass.destroy(); return; }
    sidebar.style.overflow = 'auto';
    sidebarGlass = glass;
    sidebar.classList.add('webgl-sidebar-ready');
  } catch (error) { console.warn('Sidebar glass unavailable; using CSS fallback.', error); }
  finally { sidebarPending = false; }
}
function stopSidebar() {
  sidebarGeneration++;
  sidebar?.classList.remove('webgl-sidebar-ready');
  if (sidebarGlass) { sidebarGlass.destroy(); sidebarGlass = null; }
  if (sidebar) sidebar.style.removeProperty('overflow');
}
let sidebarWasOpen = false;
if (sidebar) new MutationObserver(() => {
  const isOpen = sidebar.classList.contains('open');
  if (isOpen === sidebarWasOpen) return;
  sidebarWasOpen = isOpen;
  if (isOpen) startSidebar(); else stopSidebar();
}).observe(sidebar,{attributes:true,attributeFilter:['class']});
preference.addEventListener('change', () => { if (preference.matches) stopSidebar(); else if (sidebar?.classList.contains('open')) startSidebar(); });
