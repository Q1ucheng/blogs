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
      cornerRadius:button.clientHeight / 2,zRadius:28,refraction:.5,blurAmount:.12,
      chromAberration:.012,edgeHighlight:.035,specular:.1,fresnel:.6,shadowOpacity:.18,button:true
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
