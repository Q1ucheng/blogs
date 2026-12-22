(() => {
  const element = document.querySelector('.wayne-home__typewriter');
  if (!element || element.dataset.initialized) return;
  element.dataset.initialized = 'true';

  const first = "This is Wayne's notebook.";
  const phrases = ['What is robotics?', 'Never stop learning.', 'Curiosity is a good debugger.', 'One more experiment.', 'The World!'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  let current = first, index = 0, deleting = false, pool = [];
  element.textContent = '';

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

  function tick() {
    if (reduceMotion.matches) { element.textContent = first; return; }
    if (deleting) {
      element.textContent = current.slice(0, --index);
      if (!index) { current = nextPhrase(); deleting = false; setTimeout(tick, 380); return; }
      setTimeout(tick, 38);
    } else {
      element.textContent = current.slice(0, ++index);
      if (index === current.length) { deleting = true; setTimeout(tick, 2300); return; }
      setTimeout(tick, 75);
    }
  }
  setTimeout(tick, 350);
})();
