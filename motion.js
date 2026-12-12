// スクロールの動き：要素がふわっと現れ、写真は幕が上がるように出て、ゆっくり視差で動く。
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-motion');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  const watch = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => io.observe(el));

  let items = [];
  const collect = () => { items = [...document.querySelectorAll('[data-parallax]')]; };
  function tick() {
    const vh = innerHeight;
    for (const el of items) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -100 || box.top > vh + 100) continue;
      const k = parseFloat(el.dataset.parallax) || 0.1;
      const off = (box.top + box.height / 2 - vh / 2) * -k;
      el.style.setProperty('--py', `${off.toFixed(1)}px`);
    }
  }
  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tick(); }); } };

  const start = () => { watch(); collect(); if (!reduce) { tick(); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); } };
  // マガジン一覧は site.json から描くので、描き終わってから拾う
  (window.SITE || Promise.resolve()).then(() => requestAnimationFrame(start));
})();
