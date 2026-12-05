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
   const first = "This is Wayne's notebook.";
   const phrases = ['What is robotics?', 'Never stop learning.', '你好！', 'The World !'];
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
 let switchingTheme = false;
 document.querySelectorAll('.theme-toggle').forEach(button => {
 button.addEventListener('pointerenter', () => window.homeWallpaper?.prepare(root.dataset.theme === 'dark' ? 'light' : 'dark'), {once:true});
 button.addEventListener('focus', () => window.homeWallpaper?.prepare(root.dataset.theme === 'dark' ? 'light' : 'dark'), {once:true});
 button.addEventListener('click', async () => {
   if (switchingTheme) return;
   switchingTheme = true;
   const search = document.querySelector('.search-launch');
   search?.classList.remove('glass-revealed');
   if (search && !reduceMotion.matches) await new Promise(resolve => setTimeout(resolve, 200));
   const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
   const rect = button.getBoundingClientRect();
   const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
   const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
   root.style.setProperty('--theme-x', `${x}px`);
   root.style.setProperty('--theme-y', `${y}px`);
   root.style.setProperty('--theme-radius', `${radius}px`);
   if (window.homeWallpaper) await Promise.race([window.homeWallpaper.prepare(next), new Promise(resolve => setTimeout(resolve, 1500))]);
   const update = () => {
     root.classList.add('glass-refreshing');
     root.dataset.theme = next;
     window.homeWallpaper?.apply(next);
     try { localStorage.setItem('wayne-theme', next); } catch (_) {}
     window.refreshLiveGlass?.();
   };
   try {
     if (document.startViewTransition && !reduceMotion.matches) {
       root.classList.add('theme-switching');
       const transition = document.startViewTransition(update);
       transition.ready.catch(() => {});
       await transition.finished.catch(() => {});
     } else update();
   } catch (_) { update(); } finally {
     root.classList.remove('theme-switching', 'glass-refreshing');
     if (search) {
       try { await Promise.race([document.querySelector('#hero-wallpaper')?.decode() || Promise.resolve(), new Promise(resolve => setTimeout(resolve, 3000))]); } catch (_) {}
       window.refreshLiveGlass?.();
       await window.waitForSearchGlass?.();
       search.classList.add('glass-revealed');
     }
     switchingTheme = false;
   }
 });
 });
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
 let searchOpenSequence = 0;
 async function openSearch() {
   if (dialog.open && dialog.classList.contains('visible')) { input.focus(); return; }
   clearTimeout(closeTimer);
   const sequence = ++searchOpenSequence;
   lastFocus = document.activeElement;
   if (!dialog.open) dialog.showModal();
   input.focus();
   // Wait for the shader when available; never leave the dialog inaccessible.
   if (window.prepareSearchGlass) {
     await Promise.race([window.prepareSearchGlass(), new Promise(resolve => setTimeout(resolve, 3000))]);
   }
   if (sequence !== searchOpenSequence || !dialog.open) return;
   requestAnimationFrame(() => requestAnimationFrame(() => {
     if (sequence === searchOpenSequence && dialog.open) dialog.classList.add('visible');
   }));
 }
 function closeSearch() {
   if (!dialog.open) return;
   searchOpenSequence++;
   dialog.classList.remove('visible');
   closeTimer = setTimeout(() => { dialog.close(); if (lastFocus) lastFocus.focus(); }, reduceMotion.matches ? 0 : 480);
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
