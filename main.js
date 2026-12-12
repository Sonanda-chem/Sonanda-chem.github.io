// ページの文字部分（一覧・マガジン詳細・メディア・お問い合わせ）を data/site.json から描画する。
// 3Dの本棚（scene.js）も同じデータを window.SITE から受け取る。
{
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vars = (p) => `--c:${esc(p.color)};--line:${esc(p.line || '#F5A623')}`;
  const arrow = '<svg class="arr" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const $ = (id) => document.getElementById(id);

  const quick = (p) => `
    <li><a href="${esc(p.url)}" target="_blank" rel="noopener" style="${vars(p)}">
      <span class="q-dot"></span>
      <span class="q-name">${esc(p.magazine)}</span>
      <span class="q-target">${esc(p.target_short)}</span>${arrow}
    </a></li>`;

  let MEDIA = [];
  const ICON = {
    YouTube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3-5.8 3z"/></svg>',
    Instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/></svg>',
  };
  const chans = (p) => (p.channels || []).map((n) => MEDIA.find((m) => m.name === n)).filter(Boolean)
    .map((m) => `<a class="m-ch" href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="${esc(m.name)}で動画を見る">${ICON[m.name] || ''}<span>${esc(m.name)}</span></a>`).join('');

  const mag = (p) => `
    <article class="mag" id="${esc(p.id)}" style="${vars(p)}">
      <a class="m-hit" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${esc(p.magazine)}をNoteで読む" tabindex="-1"></a>
      <figure class="ph m-ph" data-reveal><img src="${esc(p.image)}" alt="" loading="lazy" data-parallax="0.12"></figure>
      <div class="m-head" data-reveal>
        <img class="m-thumb" src="${esc(p.thumb)}" alt="${esc(p.magazine)}のNoteマガジン見出し画像" loading="lazy">
        <p class="m-sub">そーなんだ化学</p>
        <h3>${esc(p.short)}</h3>
        <p class="m-catch">${p.catch.map(esc).join('<br>')}</p>
        <p class="m-target">${esc(p.target)}</p>
      </div>
      <div class="m-body" data-reveal>
        <p class="m-axis">${esc(p.axis)}</p>
        <dl>
          <dt>わかること</dt>
          <dd><ul>${p.learn.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></dd>
          <dt>更新内容</dt>
          <dd><ul class="m-up">${p.updates.map((u) => `<li><b>${esc(u.name)}</b>${esc(u.desc)}</li>`).join('')}</ul></dd>
          <dt>読んでほしい人</dt>
          <dd>${esc(p.reader)}</dd>
        </dl>
        <p class="m-links"><a class="line-link" href="${esc(p.url)}" target="_blank" rel="noopener">Noteで読む${arrow}</a>${chans(p)}</p>
      </div>
    </article>`;

  const render = (d) => {
    MEDIA = d.media;
    $('quick').innerHTML = d.plans.map(quick).join('');
    $('mag-list').innerHTML = d.plans.map(mag).join('');
    $('media-list').innerHTML = d.media.map((m) => `
      <li><a href="${esc(m.url)}" target="_blank" rel="noopener">
        <span class="md-name">${esc(m.name)}</span><span class="md-desc">${esc(m.desc)}</span>${arrow}
      </a></li>`).join('');
    $('contact-text').textContent = d.contact.text;
    $('contact-btn').innerHTML = esc(d.contact.label) + arrow;
    $('contact-btn').href = d.contact.url;
    return d;
  };

  // 本棚／一覧の切り替え
  const setView = (view) => {
    $('list-panel').hidden = view !== 'list';
    document.body.classList.toggle('view-list', view === 'list');
    document.querySelectorAll('.view-toggle button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  };
  document.querySelectorAll('.view-toggle button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  window.setView = setView;

  const inline = $('site-data');
  window.SITE = (inline ? Promise.resolve(JSON.parse(inline.textContent)) : fetch('data/site.json').then((r) => r.json())).then(render);
}
