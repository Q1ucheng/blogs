/* WebGL glass samples the actual hero background, a sibling of the search button. */
// Keep the settings module version aligned with this entry point.
const configVersion = new URL(import.meta.url).searchParams.get('v') || '';
const { GLASS } = await import('./glass-config.js?v=' + encodeURIComponent(configVersion));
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
  if (preference.matches) { button.classList.add('glass-revealed'); return; }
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
    requestAnimationFrame(() => requestAnimationFrame(() => button.classList.add('glass-revealed')));
    scene.querySelector('img')?.addEventListener('load', () => instance?.markChanged(scene), {once:true});

  } catch (error) {
    button?.classList.add('glass-revealed');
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

// Re-capture only while the navigation is open; limit expensive DOM captures.
let scrollCaptureTimer, lastSidebarCapture = 0;
function refreshSidebar() {
  if (!sidebarGlass || !sidebar?.classList.contains('open')) return;
  const now = performance.now();
  const run = () => { scrollCaptureTimer = null; lastSidebarCapture = performance.now(); sidebarGlass?.markChanged(layout.querySelector('main')); };
  const wait = Math.max(0, 180 - (now - lastSidebarCapture));
  if (!scrollCaptureTimer) scrollCaptureTimer = setTimeout(run, wait);
}
window.addEventListener('scroll', refreshSidebar, {passive:true});
let sliderScrollTimer;
sidebar?.addEventListener('scroll', () => {
  if (sliderScrollTimer || !sliderGlass) return;
  sliderScrollTimer = setTimeout(() => { sliderScrollTimer = null; sliderGlass?.markChanged(); }, 100);
}, {passive:true});

// One reusable WebGL slider follows the hovered or keyboard-focused item.
const slider = document.querySelector('.sidebar-slider');
let sliderGlass, sliderPending = false, sliderTarget;
async function showSlider(target) {
  if (!slider || !sidebar || preference.matches) return;
  sliderTarget = target;
  const box = target.getBoundingClientRect(), parent = sidebar.getBoundingClientRect();
  slider.style.width = box.width + 'px'; slider.style.height = box.height + 'px';
  slider.style.transform = `translate(${box.left-parent.left+sidebar.scrollLeft}px, ${box.top-parent.top+sidebar.scrollTop}px)`;
  if (sliderGlass) { slider.classList.add('visible'); return; }
  if (sliderPending) return;
  sliderPending = true;
  try {
    const { LiquidGlass } = await import('./vendor/liquidglass-59af227.js');
    if (!sidebar.classList.contains('open') || preference.matches) return;
    const glass = await LiquidGlass.init({root:sidebar, glassElements:[slider], defaults:GLASS.slider});
    if (!sidebar.classList.contains('open') || preference.matches) {glass.destroy(); return;}
    sliderGlass = glass; if (sliderTarget) slider.classList.add('visible');
  } catch (error) { console.warn('Navigation slider unavailable.', error); }
  finally { sliderPending = false; }
}
function hideSlider() {sliderTarget = null; slider?.classList.remove('visible');}
sidebar?.addEventListener('pointerover', event => {const target=event.target.closest('.navigation-items a, .navigation-items summary'); if (target) showSlider(target);});
sidebar?.addEventListener('pointerleave', hideSlider);
sidebar?.addEventListener('focusin', event => {const target=event.target.closest('.navigation-items a, .navigation-items summary'); if (target) showSlider(target);});
sidebar?.addEventListener('focusout', event => {if (!sidebar.contains(event.relatedTarget)) hideSlider();});
preference.addEventListener('change', () => {if (preference.matches) {hideSlider(); sliderGlass?.destroy(); sliderGlass = null;}});
// Release the navigation slider's WebGL context when the drawer closes.
if (sidebar) new MutationObserver(() => {
  if (sidebar.classList.contains('open')) return;
  hideSlider();
  if (sliderGlass) { sliderGlass.destroy(); sliderGlass = null; }
}).observe(sidebar, {attributes:true, attributeFilter:['class']});
