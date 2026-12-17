/* =========================================================
   NOX · 成人站点索引 — 交互
   数据来自 assets/data.js：window.NOX = { updated, cats: [[slug, name, [[站名, 链接], ...]], ...] }
   链接若只有域名，则视为 https://域名/
   ========================================================= */
(() => {
  'use strict';

  const D = window.NOX || { updated: '', cats: [] };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIMIT = 10;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(3, '0');
  const expand = u => /^https?:\/\//.test(u) ? u : 'https://' + u + '/';
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  const letter = n => ((n.match(/[\p{L}\p{N}]/u) || ['•'])[0]).toUpperCase();

  /* ---------- 数据 ---------- */
  const cats = D.cats.map(([slug, name, list], i) => ({
    i, slug, name, no: pad(i + 1),
    sites: list.map(([n, u], j) => {
      const url = u ? expand(u) : '';           // 空链接 = 链接待补充
      const host = url ? hostOf(url) : '';
      return { n, url, host, r: j + 1, ci: i, key: (n + ' ' + host).toLowerCase() };
    })
  }));
  const urlMap = new Map();
  const pendingNames = new Set();
  cats.forEach(c => c.sites.forEach(s => {
    if (!s.url) { pendingNames.add(s.n); return; }
    if (!urlMap.has(s.url)) urlMap.set(s.url, s);
  }));

  /* ---------- 状态 ---------- */
  const state = { q: '', drawer: null };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 隐私模式 */ } }
  };
  let favs = new Set(store.get('nox-favs', []));
  const saveFavs = () => store.set('nox-favs', [...favs]);

  /* ---------- 元素 ---------- */
  const grid = $('#grid');
  const chips = $('#chips');
  const q = $('#q');
  const searchBox = q.closest('.search');
  const resultBar = $('#result-bar');
  const emptyEl = $('#empty');
  const toastEl = $('#toast');

  /* ---------- 工具 ---------- */
  function hl(text, query) {
    if (!query) return esc(text);
    const i = text.toLowerCase().indexOf(query);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + query.length)) + '</mark>' + esc(text.slice(i + query.length));
  }
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';
  const ARR = '<svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function rowHTML(s, query, rank) {
    if (!s.url) {
      return `<li class="row pending"><div class="row-a"><span class="rk">${rank || s.r}</span><span class="mono" aria-hidden="true">${esc(letter(s.n))}</span><span class="nm"><b>${hl(s.n, query)}</b><small>链接待补充</small></span></div></li>`;
    }
    const on = favs.has(s.url);
    return `<li class="row" data-u="${esc(s.url)}"><a class="row-a" href="${esc(s.url)}" target="_blank" rel="nofollow noopener noreferrer"><span class="rk">${rank || s.r}</span><span class="mono" aria-hidden="true">${esc(letter(s.n))}</span><span class="nm"><b>${hl(s.n, query)}</b><small>${hl(s.host, query)}</small></span>${ARR}</a><button class="fav${on ? ' on' : ''}" type="button" aria-pressed="${on}" aria-label="收藏 ${esc(s.n)}">${STAR}</button></li>`;
  }

  function cardHTML(c, list, query) {
    const more = list.length > LIMIT;
    return `<article class="card reveal" id="c-${esc(c.slug)}" data-ci="${c.i}">
      <header class="card-hd"><span class="card-no">${c.no}</span><h2 class="card-title">${hl(c.name, query)}</h2><span class="card-count">${list.length}</span></header>
      <ol class="rows">${list.slice(0, LIMIT).map(s => rowHTML(s, query)).join('')}</ol>
      ${more ? `<button class="card-more" type="button" data-open="${c.i}">查看全部 ${list.length} 个${NEXT}</button>` : '<div class="card-pad"></div>'}
    </article>`;
  }

  function favList() { return [...favs].map(u => urlMap.get(u)).filter(Boolean); }
  function favCardHTML() {
    const list = favList();
    if (!list.length) return '';
    return `<article class="card reveal is-favs" id="favs">
      <header class="card-hd"><span class="card-no">★</span><h2 class="card-title">我的收藏</h2><span class="card-count">${list.length}</span></header>
      <ol class="rows">${list.slice(0, LIMIT).map((s, k) => rowHTML(s, '', k + 1)).join('')}</ol>
      ${list.length > LIMIT ? `<button class="card-more" type="button" data-open="fav">查看全部 ${list.length} 个${NEXT}</button>` : '<div class="card-pad"></div>'}
    </article>`;
  }

  /* ---------- 渲染目录 ---------- */
  function filtered(c) {
    const query = state.q;
    if (!query) return c.sites;
    if (c.name.toLowerCase().includes(query) || c.slug.includes(query)) return c.sites;
    return c.sites.filter(s => s.key.includes(query));
  }

  function render() {
    const query = state.q;
    let html = query ? '' : favCardHTML();
    let nSites = 0, nCats = 0;
    for (const c of cats) {
      const list = filtered(c);
      if (!list.length) continue;
      nSites += list.length; nCats++;
      html += cardHTML(c, list, query);
    }
    grid.innerHTML = html;
    emptyEl.hidden = nCats > 0 || !query;
    resultBar.hidden = !query;
    if (query) {
      resultBar.innerHTML = nCats
        ? `<span>找到 <strong>${nSites}</strong> 个站点，分布在 <strong>${nCats}</strong> 个分类</span><button type="button" data-clear>清空搜索</button>`
        : '';
    }
    buildChips();
    observe();
    onScroll();
  }

  /* ---------- 卡片入场动画 ---------- */
  let io;
  function observe() {
    if (io) io.disconnect();
    if (reduce || !('IntersectionObserver' in window)) { $$('.reveal', grid).forEach(el => el.classList.add('in')); return; }
    io = new IntersectionObserver(entries => {
      let k = 0;
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', Math.min(k++, 6) * 70 + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    $$('.reveal', grid).forEach(el => io.observe(el));
  }

  /* ---------- 鼠标聚光 ---------- */
  grid.addEventListener('pointermove', e => {
    const card = e.target.closest('.card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- 分类导航条 ---------- */
  let cardEls = [];
  let activeId = '';
  function buildChips() {
    cardEls = $$('.card', grid);
    chips.innerHTML = cardEls.map(el => {
      const fav = el.id === 'favs';
      const name = fav ? '★ 收藏' : cats[+el.dataset.ci].name;
      return `<button class="chip${fav ? ' is-fav' : ''}" type="button" role="tab" data-target="${el.id}">${esc(name)}</button>`;
    }).join('');
    activeId = '';
  }
  chips.addEventListener('click', e => {
    const b = e.target.closest('.chip');
    if (b) jumpTo(b.dataset.target);
  });

  function offsetTop() {
    return $('#topbar').offsetHeight + $('#chipbar').offsetHeight + 12;
  }
  function jumpTo(id, flash = true) {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - offsetTop();
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    el.classList.add('in');
  }

  function updateActiveChip() {
    const line = offsetTop() + 4;
    let cur = null;
    for (const el of cardEls) {
      const r = el.getBoundingClientRect();
      if (r.bottom > line) { cur = el; break; }
    }
    const id = cur ? cur.id : '';
    if (id === activeId) return;
    activeId = id;
    $$('.chip.active', chips).forEach(c => c.classList.remove('active'));
    const chip = id && chips.querySelector(`[data-target="${CSS.escape(id)}"]`);
    if (chip) {
      chip.classList.add('active');
      chips.scrollTo({ left: chip.offsetLeft - chips.clientWidth / 2 + chip.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  /* ---------- 滚动：进度条 / 顶栏 / 回到顶部 ---------- */
  const progress = $('.progress');
  const totop = $('#totop');
  const topbar = $('#topbar');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, scrollY / max) : 0;
      progress.style.setProperty('--p', p.toFixed(4));
      totop.style.setProperty('--p', p.toFixed(4));
      topbar.classList.toggle('scrolled', scrollY > 8);
      totop.classList.toggle('show', scrollY > 900);
      updateActiveChip();
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  totop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- 搜索 ---------- */
  let searchT;
  function setQuery(v) {
    const was = state.q;
    state.q = v.trim().toLowerCase();
    searchBox.classList.toggle('has-value', !!v);
    if (state.q === was) return;
    render();
    // 结果区始终从导航条下方开始，避免被遮挡
    const target = $('#directory').offsetTop - offsetTop() + 4;
    if (state.q && !was && scrollY < target) {
      scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    } else if (scrollY > target) {
      scrollTo({ top: target, behavior: 'auto' });
    }
  }
  q.addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(() => setQuery(q.value), 110); });
  function clearSearch() { q.value = ''; setQuery(''); }
  $('#q-clear').addEventListener('click', () => { clearSearch(); q.focus(); });
  $('#empty-clear').addEventListener('click', clearSearch);
  resultBar.addEventListener('click', e => { if (e.target.closest('[data-clear]')) clearSearch(); });

  /* ---------- 收藏 ---------- */
  function refreshFavCard() {
    const old = $('#favs');
    const html = state.q ? '' : favCardHTML();
    if (old) {
      if (html) old.outerHTML = html; else old.remove();
    } else if (html) {
      grid.insertAdjacentHTML('afterbegin', html);
    }
    const now = $('#favs');
    if (now) now.classList.add('in');
    buildChips();
    onScroll();
  }
  function toggleFav(btn) {
    const url = btn.closest('.row').dataset.u;
    const s = urlMap.get(url);
    const on = !favs.has(url);
    on ? favs.add(url) : favs.delete(url);
    saveFavs();
    $$('.row').forEach(r => {
      if (r.dataset.u !== url) return;
      const b = $('.fav', r);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    btn.classList.remove('pop'); void btn.offsetWidth; if (on) btn.classList.add('pop');
    toast(on ? `已收藏 ${s ? s.n : ''}` : `已取消收藏`);
    refreshFavCard();
    if (state.drawer === 'fav') openDrawer('fav', true);
  }
  document.addEventListener('click', e => {
    const fav = e.target.closest('.fav');
    if (fav) { e.preventDefault(); toggleFav(fav); return; }
    const more = e.target.closest('[data-open]');
    if (more) { openDrawer(more.dataset.open); }
  });

  /* ---------- 弹层 ---------- */
  let lastFocus = null;
  function openSheet(el) {
    lastFocus = document.activeElement;
    el.hidden = false;
    body.classList.add('locked');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  }
  function closeSheet(el) {
    if (el.hidden) return;
    el.classList.remove('open');
    setTimeout(() => {
      el.hidden = true;
      if (!$$('.sheet').some(s => !s.hidden) && $('#gate').hidden) body.classList.remove('locked');
    }, reduce ? 0 : 360);
    if (el.id === 'drawer') state.drawer = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(s); }));

  /* 分类详情抽屉 */
  const drawer = $('#drawer');
  const dq = $('#dq');
  function drawerList() {
    return state.drawer === 'fav' ? favList() : cats[+state.drawer].sites;
  }
  function renderDrawerRows() {
    const query = dq.value.trim().toLowerCase();
    const isFav = state.drawer === 'fav';
    const list = drawerList().filter(s => !query || s.key.includes(query));
    $('#drawer-rows').innerHTML = list.length
      ? list.map((s, k) => rowHTML(s, query, isFav ? k + 1 : 0)).join('')
      : '<li class="empty" style="padding:40px 0">没有匹配的站点</li>';
  }
  function openDrawer(key, keep) {
    state.drawer = key;
    const isFav = key === 'fav';
    const c = isFav ? null : cats[+key];
    $('#drawer-no').textContent = isFav ? '★ FAVORITES' : `NO.${c.no} · ${c.sites.length} 个站点`;
    $('#drawer-title').textContent = isFav ? '我的收藏' : c.name;
    if (!keep) {
      dq.value = isFav ? '' : (state.q && !(c.name.toLowerCase().includes(state.q)) ? state.q : '');
      $('#drawer-rows').scrollTop = 0;
    }
    renderDrawerRows();
    if (drawer.hidden) openSheet(drawer);
    if (!keep && matchMedia('(hover: hover)').matches) setTimeout(() => dq.focus({ preventScroll: true }), 200);
  }
  dq.addEventListener('input', renderDrawerRows);

  /* 全部分类面板 */
  const palette = $('#palette');
  const pq = $('#pq');
  const plist = $('#palette-list');
  let pIndex = 0;
  function renderPalette() {
    const query = pq.value.trim().toLowerCase();
    const list = cats.filter(c => !query || c.name.toLowerCase().includes(query) || c.slug.includes(query));
    pIndex = 0;
    plist.innerHTML = list.length
      ? list.map((c, k) => `<button class="pl-item${k === 0 && query ? ' kbd' : ''}" type="button" data-ci="${c.i}"><b>${c.no}</b><span>${hl(c.name, query)}</span><i>${c.sites.length}</i></button>`).join('')
      : '<p class="empty" style="grid-column:1/-1;padding:40px 0">没有匹配的分类</p>';
  }
  function openPalette() {
    pq.value = '';
    renderPalette();
    openSheet(palette);
    plist.scrollTop = 0;
    if (matchMedia('(hover: hover)').matches) setTimeout(() => pq.focus({ preventScroll: true }), 200);
  }
  function pickCategory(ci) {
    closeSheet(palette);
    const c = cats[ci];
    if (state.q && !filtered(c).length) clearSearch();
    if (!document.getElementById('c-' + c.slug)) clearSearch();
    setTimeout(() => jumpTo('c-' + c.slug), reduce ? 0 : 120);
  }
  $('#open-palette').addEventListener('click', openPalette);
  pq.addEventListener('input', renderPalette);
  plist.addEventListener('click', e => { const b = e.target.closest('.pl-item'); if (b) pickCategory(+b.dataset.ci); });
  pq.addEventListener('keydown', e => {
    const items = $$('.pl-item', plist);
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      pIndex = (pIndex + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((it, k) => it.classList.toggle('kbd', k === pIndex));
      items[pIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pickCategory(+items[pIndex].dataset.ci);
    }
  });

  /* ---------- 跑马灯 ---------- */
  function buildMarquee() {
    const half = Math.ceil(cats.length / 2);
    const item = c => `<a class="mq-item" href="#c-${esc(c.slug)}" data-ci="${c.i}"><b>${c.no}</b>${esc(c.name)}</a>`;
    const a = cats.slice(0, half).map(item).join('');
    const b = cats.slice(half).map(item).join('');
    $('#mq1').innerHTML = a + a;
    $('#mq2').innerHTML = b + b;
  }
  $('.marquee').addEventListener('click', e => {
    const a = e.target.closest('.mq-item');
    if (!a) return;
    e.preventDefault();
    pickCategory(+a.dataset.ci);
  });

  /* ---------- 随机探索 ---------- */
  $('#random').addEventListener('click', () => {
    if (state.q) clearSearch();
    const pool = cats.filter(c => c.sites.some(s => s.url));
    const c = pool[Math.floor(Math.random() * pool.length)];
    const linked = c.sites.filter(s => s.url);
    const s = linked[Math.floor(Math.random() * linked.length)];
    jumpTo('c-' + c.slug);
    toast(`随机推荐：${s.n}`);
    setTimeout(() => {
      if (s.r <= LIMIT) {
        const card = document.getElementById('c-' + c.slug);
        const row = card && $$('.row', card).find(r => r.dataset.u === s.url);
        if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
      } else {
        openDrawer(String(c.i));
        setTimeout(() => {
          const row = $$('#drawer-rows .row').find(r => r.dataset.u === s.url);
          if (row) { row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); row.classList.add('flash'); }
        }, 380);
      }
    }, reduce ? 0 : 650);
  });

  /* ---------- 主题切换（圆形扩散） ---------- */
  const themeBtn = $('#theme');
  function syncThemeColor() {
    const m = $('meta[name="theme-color"]');
    if (m) m.content = root.dataset.theme === 'dark' ? '#09090b' : '#fafaf8';
  }
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; store.set('nox-theme', next); localStorage.setItem('nox-theme', next); syncThemeColor(); };
    if (!document.startViewTransition || reduce) { apply(); return; }
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    if (localStorage.getItem('nox-theme')) return;
    root.dataset.theme = e.matches ? 'light' : 'dark';
    syncThemeColor();
  });

  /* ---------- 键盘 ---------- */
  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); q.select(); return; }
    if (e.key === 'Escape') {
      const open = $$('.sheet').find(s => !s.hidden);
      if (open) { closeSheet(open); return; }
      if (document.activeElement === q && q.value) { clearSearch(); return; }
      if (document.activeElement === q) q.blur();
    }
  });

  /* ---------- 数字滚动 ---------- */
  function countUp(el, to) {
    if (reduce) { el.textContent = to.toLocaleString(); return; }
    const t0 = performance.now(), dur = 1500;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * e).toLocaleString();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- 18+ 确认 ---------- */
  const gate = $('#gate');
  function startCounters() {
    setTimeout(() => {
      countUp($('[data-count="cats"]'), cats.length);
      countUp($('[data-count="sites"]'), urlMap.size + pendingNames.size);
    }, 500);
  }
  if (!store.get('nox-adult', false)) {
    gate.hidden = false;
    body.classList.add('locked');
    $('#gate-yes').addEventListener('click', () => {
      store.set('nox-adult', true);
      gate.classList.add('out');
      setTimeout(() => { gate.hidden = true; body.classList.remove('locked'); }, reduce ? 0 : 500);
      startCounters();
    });
    setTimeout(() => $('#gate-yes').focus(), 300);
  } else {
    startCounters();
  }

  /* ---------- 初始化 ---------- */
  const upd = D.updated ? D.updated.replace(/-/g, '.') : '';
  $('#updated').textContent = upd;
  $('#updated').dateTime = D.updated || '';
  $('#updated-2').textContent = upd;
  syncThemeColor();
  buildMarquee();
  render();
  if (location.hash.startsWith('#c-')) setTimeout(() => jumpTo(location.hash.slice(1), false), 300);
})();
