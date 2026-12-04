(() => {
 const root = document.documentElement;
 const dialog = document.querySelector('.search-dialog');
 const input = document.querySelector('#search-input');
 const results = document.querySelector('.search-results');
 const sidebar = document.querySelector('.sidebar');
 const menu = document.querySelector('.menu-toggle');
 const mobileMenu = document.querySelector('.mobile-brand');
 const backdrop = document.querySelector('.drawer-backdrop');
 let sidebarTrigger = menu;
 let lastFocus, closeTimer, docs, loading;
 const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

 const about = document.querySelector('.about-page');
 if (about && !reduceMotion.matches) {
   const walker = document.createTreeWalker(about, NodeFilter.SHOW_TEXT, {
     acceptNode: node => node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
   });
   const nodes = [];
   while (walker.nextNode()) nodes.push({ node: walker.currentNode, chars: Array.from(walker.currentNode.nodeValue) });
   nodes.forEach(item => { item.node.nodeValue = ''; });
   let item = 0, offset = 0;
   function typeAbout() {
     if (reduceMotion.matches) { nodes.forEach(entry => { entry.node.nodeValue = entry.chars.join(''); }); return; }
     if (item >= nodes.length) return;
     const entry = nodes[item];
     const char = entry.chars[offset++];
     entry.node.nodeValue += char;
     if (offset >= entry.chars.length) { item++; offset = 0; }
     const hesitation = char === ' ' && Math.random() < 0.06 ? 180 + Math.random() * 220 : 0;
     setTimeout(typeAbout, 36 + Math.random() * 18 + hesitation);
   }
   setTimeout(typeAbout, 200);
 }

 const typewriter = document.querySelector('.typewriter');
 if (typewriter && !reduceMotion.matches) {
   const first = "This is Wayne's digital notebook.";
   const phrases = ['What is robotics?', 'Never stop learning.', 'Curiosity is a good debugger.', 'One more experiment.', 'It worked on my machine.'];
   let current = first, index = current.length, deleting = false, pool = [];
   function nextPhrase() {
     if (!pool.length) {
       pool = phrases.slice();
       for (let i = pool.length - 1; i > 0; i--) {
         const j = Math.floor(Math.random() * (i + 1));
         [pool[i], pool[j]] = [pool[j], pool[i]];
       }
       if (pool[pool.length - 1] === current) [pool[0], pool[pool.length - 1]] = [pool[pool.length - 1], pool[0]];
     }
     return pool.pop();
   }
   typewriter.textContent = '';
   index = 0;
   function tick() {
     if (reduceMotion.matches) { typewriter.textContent = first; return; }
     if (deleting) {
       index--;
       typewriter.textContent = current.slice(0, index);
       if (!index) { current = nextPhrase(); deleting = false; setTimeout(tick, 380); return; }
       setTimeout(tick, 38);
     } else {
       index++;
       typewriter.textContent = current.slice(0, index);
       if (index === current.length) { deleting = true; setTimeout(tick, 2300); return; }
       setTimeout(tick, 75);
     }
   }
   setTimeout(tick, 350);
 }
 document.querySelectorAll('.theme-toggle').forEach(button => button.addEventListener('click', () => {
   root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
   try { localStorage.setItem('wayne-theme', root.dataset.theme); } catch (_) {}
 }));
 function setSidebar(open) {
   if (open && !sidebar.dataset.loaded) {
     sidebar.querySelector('.navigation-items').append(document.querySelector('#navigation-template').content.cloneNode(true));
     sidebar.dataset.loaded = 'true';
   }
   sidebar.classList.toggle('open', open);
   menu.setAttribute('aria-expanded', String(open));
   mobileMenu.setAttribute('aria-expanded', String(open));
   backdrop.hidden = !open;
   if (open) sidebar.querySelector('.sidebar-close').focus();
   else sidebarTrigger.focus();
 }
 menu.addEventListener('click', () => { sidebarTrigger = menu; setSidebar(!sidebar.classList.contains('open')); });
 mobileMenu.addEventListener('click', () => { sidebarTrigger = mobileMenu; setSidebar(!sidebar.classList.contains('open')); });
 backdrop.addEventListener('click', () => setSidebar(false));
 document.querySelector('.sidebar-close').addEventListener('click', () => setSidebar(false));
 document.addEventListener('keydown', event => {
   if (event.key === 'Escape' && sidebar.classList.contains('open') && !dialog.open) setSidebar(false);
   if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
     event.preventDefault(); openSearch();
   }
 });
 function openSearch() {
   if (dialog.open && dialog.classList.contains('visible')) { input.focus(); return; }
   clearTimeout(closeTimer);
   lastFocus = document.activeElement;
   if (!dialog.open) dialog.showModal();
   requestAnimationFrame(() => { dialog.classList.add('visible'); input.focus(); });
 }
 function closeSearch() {
   if (!dialog.open) return;
   dialog.classList.remove('visible');
   closeTimer = setTimeout(() => { dialog.close(); if (lastFocus) lastFocus.focus(); }, reduceMotion.matches ? 0 : 220);
 }
 async function search() {
   const q = input.value.trim().toLowerCase();
   if (!q) { results.textContent = 'Search article titles and content'; return; }
   try {
     loading ||= fetch(document.body.dataset.base + '/search/search_index.json').then(response => { if (!response.ok) throw Error(); return response.json(); });
     docs ||= (await loading).docs;
     if (input.value.trim().toLowerCase() !== q) return;
     results.replaceChildren();
     const matches = docs.filter(d => (d.title + ' ' + d.text).toLowerCase().includes(q)).slice(0, 20);
     if (!matches.length) { results.textContent = 'No results found'; return; }
     matches.forEach(d => {
       const a = document.createElement('a'), title = document.createElement('strong'), desc = document.createElement('small');
       a.href = document.body.dataset.base + '/' + d.location;
       title.textContent = d.title;
       desc.textContent = d.text.replace(/<[^>]*>/g, '').slice(0, 100);
       a.append(title, desc); results.append(a);
     });
   } catch (_) { loading = null; results.textContent = 'Unable to load search. Please try again.'; }
 }
 const glassSearch = document.querySelector('.search-launch');
 // Create a small displacement map that bends the backdrop at the capsule edge.
 // Browsers that do not support SVG backdrop filters retain the CSS glass style.
 if (glassSearch && CSS.supports('backdrop-filter', 'url(#liquid-lens)') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
   const ns = 'http://www.w3.org/2000/svg';
   const svg = document.createElementNS(ns, 'svg');
   svg.setAttribute('aria-hidden', 'true');
   svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
   svg.innerHTML = '<defs><filter id="liquid-lens" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage id="liquid-map" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
   document.body.appendChild(svg);
   const map = svg.querySelector('#liquid-map');
   let timer;
   function updateLens() {
     const bounds = glassSearch.getBoundingClientRect();
     const width = Math.max(1, Math.round(bounds.width));
     const height = Math.max(1, Math.round(bounds.height));
     const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
     const context = canvas.getContext('2d'); if (!context) return;
     const pixels = context.createImageData(width, height);
     const radius = height / 2, halfLine = Math.max(0, (width - height) / 2);
     for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
       const dx = x - width / 2, dy = y - height / 2;
       const nx = dx - Math.max(-halfLine, Math.min(halfLine, dx));
       const distance = Math.hypot(nx, dy) || 1;
       const edge = Math.max(0, Math.min(1, (distance - radius + 14) / 14));
       const strength = edge * edge * .42;
       const i = (y * width + x) * 4;
       pixels.data[i] = 128 - 127 * strength * nx / distance;
       pixels.data[i + 1] = 128 - 127 * strength * dy / distance;
       pixels.data[i + 2] = 128; pixels.data[i + 3] = 255;
     }
     context.putImageData(pixels, 0, 0);
     map.setAttribute('href', canvas.toDataURL());
     glassSearch.classList.add('liquid-refractive');
   }
   updateLens();
   window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(updateLens, 200); }, { passive: true });
 }
 if (glassSearch && matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion.matches) {
   glassSearch.addEventListener('pointermove', event => {
     const bounds = glassSearch.getBoundingClientRect();
     glassSearch.style.setProperty('--glass-x', `${(event.clientX - bounds.left) / bounds.width * 100}%`);
     glassSearch.style.setProperty('--glass-y', `${(event.clientY - bounds.top) / bounds.height * 100}%`);
   });
   glassSearch.addEventListener('pointerleave', () => {
     glassSearch.style.removeProperty('--glass-x'); glassSearch.style.removeProperty('--glass-y');
   });
 }
 document.querySelectorAll('.search-open').forEach(button => button.addEventListener('click', openSearch));
 document.querySelector('.search-close').addEventListener('click', closeSearch);
 dialog.addEventListener('cancel', event => { event.preventDefault(); closeSearch(); });
 dialog.addEventListener('click', event => { if (event.target === dialog) closeSearch(); });
 input.addEventListener('input', search);
})();
