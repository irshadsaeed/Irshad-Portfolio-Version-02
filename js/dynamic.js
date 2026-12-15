/* ══════════════════════════════════════════════
   Dynamic content: projects, stats, CV and roles
   come from /api/content (managed in /admin).
   If the API is unreachable, the HTML already
   in the page stays as it is.
   ══════════════════════════════════════════════ */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const grid = document.getElementById('projectsGrid');
  const filter = document.getElementById('projectFilter');

  function card(p, i) {
    const live = p.live ? `<a href="${esc(p.live)}" class="proj-action" target="_blank" rel="noopener" aria-label="Live demo" data-track="${esc(p.id)}"><i class="bi bi-eye-fill"></i></a>` : '';
    const gh = p.github ? `<a href="${esc(p.github)}" class="proj-action" target="_blank" rel="noopener" aria-label="Source code" data-track="${esc(p.id)}"><i class="bi bi-github"></i></a>` : '';
    return `<div class="project-card${p.featured ? ' featured' : ''}" data-category="${esc(p.category)}">
      <div class="project-thumb">
        <span class="proj-cat">${esc(p.label || p.category)}</span>
        <img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" />
        ${live || gh ? `<div class="project-overlay">${live}${gh}</div>` : ''}
      </div>
      <div class="project-body">
        ${p.badge ? `<span class="proj-live-badge">${esc(p.badge)}</span>` : ''}
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.description)}</p>
        <div class="proj-tech">${(p.tech || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </div>
      <span class="proj-number">${String(i + 1).padStart(2, '0')}</span>
    </div>`;
  }

  function renderFilters(projects, order) {
    const present = [...new Set(projects.map((p) => p.category))];
    const cats = [...(order || []).filter((c) => present.includes(c)), ...present.filter((c) => !(order || []).includes(c))];
    const label = (c) => (c === 'Prestashop Module' ? 'PrestaShop' : c);
    filter.innerHTML = `<button class="filter-btn active" data-cat="all">All</button>` +
      cats.map((c) => `<button class="filter-btn" data-cat="${esc(c)}">${esc(label(c))}</button>`).join('');
  }

  function apply(data) {
    const { projects, settings } = data;
    if (Array.isArray(projects) && projects.length && grid) {
      grid.innerHTML = projects.map(card).join('');
      renderFilters(projects, settings && settings.categories);
      if (typeof revealObs !== 'undefined') grid.querySelectorAll('.project-card').forEach((el) => revealObs.observe(el));
    }
    if (settings) {
      const s = settings.stats || {};
      const map = { 0: s.projects, 1: s.years, 2: s.clients };
      document.querySelectorAll('.hero-stats [data-count]').forEach((el, i) => {
        if (map[i] == null) return;
        el.setAttribute('data-count', map[i]);
        if (el.textContent !== '0') el.textContent = map[i];
      });
      if (settings.cvUrl) document.querySelectorAll('a[href*="assets/cv/"], a[data-cv]').forEach((a) => { a.href = settings.cvUrl; a.setAttribute('data-cv', ''); });
      if (Array.isArray(settings.roles) && settings.roles.length && typeof roles !== 'undefined') { roles.splice(0, roles.length, ...settings.roles); try { ri = 0; ci = 0; deleting = false; } catch {} }
    }
  }

  fetch('/api/content', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(apply)
    .catch(() => {});

  /* privacy-friendly visit + project click counter (no cookies, no personal data) */
  const beacon = (body) => { try { navigator.sendBeacon('/api/track', new Blob([JSON.stringify(body)], { type: 'application/json' })); } catch {} };
  if (!sessionStorage.getItem('v')) { try { sessionStorage.setItem('v', '1'); } catch {} beacon({}); }
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-track]'); if (a) beacon({ project: a.dataset.track }); });
})();
