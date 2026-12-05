/* WebGL glass samples the actual hero background, a sibling of the search button. */
// Visual parameters: adjust these presets for each component.
const GLASS = {
  search: {cornerRadius:28, blurAmount:.3, button:true},
  sidebar: {cornerRadius:0, blurAmount:.3, refraction:.69, shadowOpacity:.3},
  dialog: {cornerRadius:22, blurAmount:.4, refraction:.69, shadowOpacity:.25},
  code: {cornerRadius:12, blurAmount:.2, refraction:.55, shadowOpacity:.15}
};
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
    const { LiquidGlass } = await import('./vendor/liquidglass-59af227.js');
    if (preference.matches || current !== generation) return;
    const glass = await LiquidGlass.init({root, glassElements:[button], defaults:GLASS.search});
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
  if (!sidebar || !layout || preference.matches || sidebarPending || sidebarGlass) return;
  sidebarPending = true;
  const current = ++sidebarGeneration;
  try {
    const {LiquidGlass} = await import('./vendor/liquidglass-59af227.js');
    if (current !== sidebarGeneration || !sidebar.classList.contains('open')) return;
    const glass = await LiquidGlass.init({root:layout, glassElements:[sidebar], defaults:GLASS.sidebar});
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

// The modal is a direct child of the layout root. Keep the native dialog and
// its focus handling; the library only draws its material.
const dialog = document.querySelector('.search-dialog');
let dialogGlass, dialogPending = false, dialogGeneration = 0;
async function startDialog() {
  if (!dialog || !layout || preference.matches || dialogPending || dialogGlass || !dialog.open) return;
  dialogPending = true; const current = ++dialogGeneration;
  try {
    const { LiquidGlass } = await import('./vendor/liquidglass-59af227.js');
    if (!dialog.open || current !== dialogGeneration) return;
    const glass = await LiquidGlass.init({root:layout, glassElements:[dialog], defaults:GLASS.dialog});
    if (!dialog.open || current !== dialogGeneration) { glass.destroy(); return; }
    dialogGlass = glass; dialog.classList.add('webgl-dialog-ready');
  } catch (error) { console.warn('Dialog glass unavailable; using solid fallback.', error); }
  finally { dialogPending = false; }
}
function stopDialog() { dialogGeneration++; dialog?.classList.remove('webgl-dialog-ready'); if (dialogGlass) {dialogGlass.destroy(); dialogGlass = null;} }
dialog?.addEventListener('liquid-open', startDialog);
dialog?.addEventListener('close', stopDialog);
preference.addEventListener('change', () => { if (preference.matches) stopDialog(); else if (dialog?.open) startDialog(); });

// One small rendering root per visible code block. Disconnect off-screen blocks
// to avoid keeping a WebGL context for every code snippet in a long article.
const codeStates = new Map();
const visibleCode = new Set();
const MAX_CODE_CONTEXTS = 3;
function pumpCode() {
  if (preference.matches) return;
  for (const host of visibleCode) {
    if (codeStates.size >= MAX_CODE_CONTEXTS) break;
    if (!codeStates.has(host)) startCode(host);
  }
}
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => { if (entry.isIntersecting) visibleCode.add(entry.target); else { visibleCode.delete(entry.target); stopCode(entry.target); } });
  pumpCode();
}, {rootMargin:'100px 0px'}) : null;
async function startCode(host) {
  if (preference.matches || codeStates.has(host)) return;
  const token = {}; codeStates.set(host, token);
  try {
    const {LiquidGlass} = await import('./vendor/liquidglass-59af227.js');
    if (preference.matches || codeStates.get(host) !== token) return;
    const block = host.querySelector('.highlight');
    const glass = await LiquidGlass.init({root:host, glassElements:[block], defaults:GLASS.code});
    if (preference.matches || codeStates.get(host) !== token) { glass.destroy(); return; }
    token.instance = glass; block.style.overflow = 'hidden'; block.classList.add('webgl-code-ready');
  } catch (error) { codeStates.delete(host); visibleCode.delete(host); console.warn('Code glass unavailable; using solid fallback.', error); }
  finally { pumpCode(); }
}
function stopCode(host) {
  const token = codeStates.get(host); if (!token) return;
  codeStates.delete(host); const block = host.querySelector('.highlight');
  block?.classList.remove('webgl-code-ready'); if (token.instance) token.instance.destroy();
  block?.style.removeProperty('overflow');
}
document.querySelectorAll('.article .highlight').forEach(block => {
  const host = document.createElement('div'); host.className = 'code-glass-root';
  const scene = document.createElement('div'); scene.className = 'code-glass-scene'; scene.setAttribute('aria-hidden','true');
  block.parentNode.insertBefore(host, block); host.append(scene,block);
  if (observer) observer.observe(host);
});
preference.addEventListener('change', () => {
  if (preference.matches) [...codeStates.keys()].forEach(stopCode);
  else pumpCode();
});
