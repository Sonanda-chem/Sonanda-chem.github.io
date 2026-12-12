// 濃紺の書斎の写真に、4冊の本を重ねる。
// ふれると本が少し持ち上がって名札が出る。選ぶと棚から出て、こちらを向いて開く（CSS 3D）。
(async () => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const win = (p, [a, b]) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));
  const lerp = (a, b, t) => a + (b - a) * t;

  // 縦書きの数字（30、40など）は横に並べて1文字分に
  const tcy = (t) => esc(t).replace(/\d{2,}/g, (n) => `<span class="tcy">${n}</span>`);
  const IMG = { w: 1672, h: 941, src: 'assets/hero-shelf.jpg' };
  // 写真の中の4冊の背表紙（画像の画素で）
  const SPINES = [[440, 268, 486, 451], [490, 268, 535, 451], [539, 268, 584, 451], [588, 268, 634, 451]];
  const FLASK = [637, 317, 713, 453];

  const hero = document.querySelector('.hero');
  const photo = $('photo'), wrap = photo.parentElement;
  const D = await window.SITE;
  const plans = D.plans;
  addEventListener('load', () => plans.forEach((p) => { for (const u of [p.image, p.thumb]) { const im = new Image(); im.src = u; } }));

  // ---------- 写真の置き方 ----------
  let scale = 1, mobile = false;
  const pct = (v, total) => `${(v / total) * 100}%`;
  function layout() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    mobile = W / H < 0.85;
    scale = Math.max(W / IMG.w, H / IMG.h);
    const w = IMG.w * scale, h = IMG.h * scale;
    const fx = mobile ? 0.36 : W / H > 1.9 ? 0.5 : 0.56;
    const left = Math.min(0, Math.max(W - w, W / 2 - w * fx));
    const top = Math.min(0, Math.max(H - h, H / 2 - h * 0.5));
    Object.assign(photo.style, { width: `${w}px`, height: `${h}px`, left: `${left}px`, top: `${top}px` });
    photo.style.setProperty('--s', scale);
    sizeDust();
  }

  // ---------- 背表紙 ----------
  $('spines').innerHTML = plans.map((p, i) => {
    const [x0, y0, x1, y1] = SPINES[i];
    return `<button type="button" class="spine" data-i="${i}" style="left:${pct(x0, IMG.w)};top:${pct(y0, IMG.h)};width:${pct(x1 - x0, IMG.w)};height:${pct(y1 - y0, IMG.h)};background-size:${(IMG.w / (x1 - x0)) * 100}% ${(IMG.h / (y1 - y0)) * 100}%;background-position:${(x0 / (IMG.w - (x1 - x0))) * 100}% ${(y0 / (IMG.h - (y1 - y0))) * 100}%" aria-label="${esc(p.magazine)}（${esc(p.target_short)}）を開く"><span class="spine-name">${tcy(p.spine || p.target_short)}</span><span class="spine-brand">そーなんだ化学</span></button>`;
  }).join('');
  const spines = [...document.querySelectorAll('.spine')];
  const f = FLASK; Object.assign($('flask').style, { left: pct(f[0], IMG.w), top: pct(f[1], IMG.h), width: pct(f[2] - f[0], IMG.w), height: pct(f[3] - f[1], IMG.h) });

  // 名札
  const tip = $('tip');
  const showTip = (i) => {
    if (i < 0 || opened >= 0) { tip.classList.remove('on'); return; }
    const r = spines[i].getBoundingClientRect(), hr = hero.getBoundingClientRect();
    tip.style.left = `${r.left + r.width / 2 - hr.left}px`;
    tip.style.top = `${r.top - hr.top - 12}px`;
    tip.querySelector('b').textContent = plans[i].target_short;
    tip.querySelector('span').textContent = '手に取って開く';
    tip.classList.add('on');
  };
  spines.forEach((s, i) => {
    s.addEventListener('mouseenter', () => showTip(i));
    s.addEventListener('focus', () => showTip(i));
    s.addEventListener('mouseleave', () => showTip(-1));
    s.addEventListener('blur', () => showTip(-1));
    s.addEventListener('click', () => open(i));
  });

  // ---------- 視点が少しついてくる ----------
  let mx = 0, my = 0, tx = 0, ty = 0;
  if (!reduce) hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });

  // ---------- 光の中のほこり ----------
  const dust = $('dust'), dctx = dust.getContext('2d');
  const motes = Array.from({ length: 70 }, () => ({ x: 0.55 + Math.random() * 0.45, y: Math.random(), r: 0.4 + Math.random() * 1.4, v: 0.002 + Math.random() * 0.006, ph: Math.random() * 6 }));
  function sizeDust() {
    const r = photo.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    dust.width = r.width * dpr; dust.height = r.height * dpr;
  }
  function drawDust(t) {
    const w = dust.width, h = dust.height, k = w / IMG.w;
    dctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      if (!reduce) { m.y -= m.v * 0.016; m.x += Math.sin(t * 0.0004 + m.ph) * 0.00012; if (m.y < 0) m.y = 1; }
      const a = 0.25 + 0.35 * Math.sin(t * 0.001 + m.ph) ** 2;
      dctx.fillStyle = `rgba(255,226,180,${a})`;
      dctx.beginPath(); dctx.arc(m.x * w, m.y * h, m.r * k * 1.6, 0, 7); dctx.fill();
    }
  }

  // ---------- 本を開く ----------
  const stage = $('stage'), book = $('book'), cover = $('b-cover'), reader = $('reader');
  let opened = -1, prog = 0, dir = 0, from = null, last = 0;
  const PH = { travel: [0, 0.86], turn: [0.14, 0.86], open: [0.36, 1] };

  function fill(p, i) {
    const line = p.line || '#F5A623';
    book.style.setProperty('--c', p.color);
    book.style.setProperty('--line', line);
    stage.style.setProperty('--stage-img', `url(${p.image})`);
    const [x0, y0, x1, y1] = SPINES[i];
    const sp = $('b-spine');
    sp.style.backgroundImage = `url(${IMG.src})`;
    sp.style.backgroundSize = `${(IMG.w / (x1 - x0)) * 100}% ${(IMG.h / (y1 - y0)) * 100}%`;
    sp.style.backgroundPosition = `${(x0 / (IMG.w - (x1 - x0))) * 100}% ${(y0 / (IMG.h - (y1 - y0))) * 100}%`;
    sp.querySelector('span').innerHTML = tcy(p.spine || p.target_short);
    $('cover-out').innerHTML = `<div class="in">
      <span class="co-band top"></span>
      <p class="co-sub">そーなんだ化学</p>
      <p class="co-name" style="font-size:${Math.min(11.5, 70 / p.short.length)}cqw">${esc(p.short)}</p>
      <span class="co-rule"></span>
      <p class="co-catch">${p.catch.map(esc).join('<br>')}</p>
      <svg class="co-plant" aria-hidden="true"><use href="#plant"/></svg>
      <span class="co-band bottom"></span></div>`;
    $('page-left').innerHTML = `
      <div class="pg-ph" style="background-image:url(${esc(p.image)})"></div>
      <div class="in in-left">
      <p class="pg-sub">そーなんだ化学</p>
      <h3 class="pg-name">${esc(p.short)}</h3>
      <span class="pg-rule"></span>
      <p class="pg-catch">${p.catch.map(esc).join('<br>')}</p>
      <p class="pg-target">${esc(p.target)}</p>
      <p class="pg-axis pg-axis-l">${esc(p.axis)}</p></div>`;
    $('page-right').innerHTML = `<div class="in">
      <img class="pg-thumb" src="${esc(p.thumb)}" alt="${esc(p.magazine)}のNoteマガジン見出し画像">
      <p class="pg-label">このマガジンでわかること</p>
      <ul class="pg-list">${p.learn.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="pg-label">更新内容</p>
      <p class="pg-tags">${p.updates.map((u) => `<span>${esc(u.name)}</span>`).join('')}</p>
      <a class="pg-go" href="${esc(p.url)}" target="_blank" rel="noopener">Noteでマガジンを読む →</a>${(p.channels || []).length ? `<span class="pg-ch">動画は ${p.channels.map((n) => { const m = D.media.find((x) => x.name === n); return m ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(n)}</a>` : ''; }).join(' ／ ')}</span>` : ''}</div>`;
    $('r-info').innerHTML = `<img class="ri-thumb" src="${esc(p.thumb)}" alt=""><b>${esc(p.magazine)}</b><span>${esc(p.target)}</span><span class="ri-axis">${esc(p.axis)}</span>`;
    $('r-link').href = p.url;
    $('r-link').setAttribute('aria-label', `${p.magazine}をNoteで読む`);
  }

  function dims() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    // スマホは表紙だけ大きく見せて、説明は下の札に。PCは見開きまで開く。
    const W = mobile ? Math.min(sw * 0.56, (sh - 330) / 1.42) : Math.min(400, (sw * 0.8) / 2, (sh - 150) / 1.42);
    return { sw, sh, W, H: W * 1.42, T: W * 0.26 };
  }
  function open(i) {
    if (opened >= 0) return;
    opened = i; showTip(-1);
    fill(plans[i], i);
    stage.hidden = false;
    const d = dims();
    book.style.width = `${d.W}px`; book.style.height = `${d.H}px`; book.style.setProperty('--T', `${d.T}px`);
    const r = spines[i].getBoundingClientRect(), s = stage.getBoundingClientRect();
    from = { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, s: r.height / d.H };
    spines[i].classList.add('out');
    document.body.classList.add('reading');
    dir = 1; last = 0;
    if (reduce) prog = 0.999;
    setTimeout(() => $('r-close').focus({ preventScroll: true }), 900);
  }
  function close() {
    if (opened < 0 || dir === -1) return;
    dir = -1;
    document.body.classList.remove('reading');
    if (reduce) prog = 0.001;
  }
  $('r-close').addEventListener('click', close);
  stage.addEventListener('click', (e) => { if (e.target === stage) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  function pose() {
    if (!from) return;
    const d = dims(), p = prog;
    const a = win(p, PH.travel), r = win(p, PH.turn), o = mobile ? 0 : win(p, PH.open);
    const cx = lerp(from.x, d.sw / 2 + (d.W / 2) * o, a);
    const cy = lerp(from.y, mobile ? 40 + d.H / 2 + 30 : d.sh / 2 - 34, a);
    const sc = lerp(from.s, 1, a);
    book.style.transform = `translate(${cx - d.W / 2}px, ${cy - d.H / 2}px) scale(${sc}) rotateY(${90 * (1 - r)}deg) rotateX(${3 * (1 - o) * a}deg)`;
    cover.style.transform = `translateZ(${d.T / 2}px) rotateY(${-176 * o}deg)`;
    stage.style.setProperty('--veil', a);
    reader.style.opacity = win(p, [0.75, 1]);
  }

  // ---------- フラスコ ----------
  $('flask').addEventListener('click', () => {
    const r = $('flask').getBoundingClientRect(), hr = hero.getBoundingClientRect();
    for (let k = 0; k < 12; k++) {
      const b = document.createElement('span'); b.className = 'bubble';
      b.style.left = `${r.left - hr.left + r.width * (0.3 + Math.random() * 0.4)}px`;
      b.style.top = `${r.top - hr.top + r.height * 0.8}px`;
      b.style.setProperty('--d', `${k * 70}ms`); b.style.setProperty('--sz', `${3 + Math.random() * 5}px`);
      hero.appendChild(b); setTimeout(() => b.remove(), 2200);
    }
    const pop = document.createElement('span'); pop.className = 'pop'; pop.textContent = 'え！';
    pop.style.left = `${r.left - hr.left + r.width / 2}px`; pop.style.top = `${r.top - hr.top}px`;
    hero.appendChild(pop); setTimeout(() => pop.remove(), 1400);
  });

  // ---------- 毎フレーム ----------
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016; last = t;
    if (dir) {
      prog = Math.min(1, Math.max(0, prog + (dir * dt) / (dir > 0 ? 1.6 : 1.2)));
      pose();
      if (prog === 1 && dir > 0) dir = 0;
      if (prog === 0 && dir < 0) {
        dir = 0; stage.hidden = true; spines[opened]?.classList.remove('out');
        spines[opened]?.focus({ preventScroll: true }); opened = -1; from = null;
      }
    }
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    photo.style.transform = `translate(${-mx * 10}px, ${-my * 6}px) scale(1.035)`;
    if (hero.getBoundingClientRect().bottom > 0) drawDust(t);
  }
  addEventListener('resize', () => { layout(); if (opened >= 0) pose(); });
  layout();
  requestAnimationFrame(frame);
  window.__shelf = { open, close };
})();
