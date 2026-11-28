(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const csrf = () => document.querySelector('meta[name=csrf]').content;
  const base = (window.FAMO && FAMO.base) || '';
  const faNum = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

  async function api(path, data) {
    const fd = new FormData();
    Object.entries(data || {}).forEach(([k, v]) => fd.append(k, v));
    const r = await fetch(base + '/api/' + path, { method: 'POST', body: fd, headers: { 'X-CSRF': csrf(), 'Accept': 'application/json' } });
    return r.json().catch(() => ({ ok: false, error: 'خطا در ارتباط با سرور' }));
  }
  window.famoApi = api;

  /* toast */
  let tt;
  function toast(msg, link) {
    const t = $('.toast');
    t.innerHTML = '<span></span>' + (link ? '<a href="' + link.href + '">' + link.text + '</a>' : '');
    t.firstChild.textContent = msg;
    t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3200);
  }
  window.famoToast = toast;

  /* image shimmer -> loaded */
  function watchImages(root) {
    $$('.ph img', root).forEach(img => {
      const ph = img.closest('.ph');
      const done = () => ph.classList.add('loaded');
      if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
    });
  }
  watchImages(document);

  /* rails with scroll-position line */
  function initRail(rail) {
    const bar = rail.nextElementSibling;
    if (!bar || !bar.classList.contains('rail-bar') || rail.dataset.ready) return;
    rail.dataset.ready = 1;
    const thumb = bar.firstElementChild;
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 4) { bar.classList.add('hide'); return; }
      bar.classList.remove('hide');
      const ratio = rail.clientWidth / rail.scrollWidth;
      const w = Math.max(.18, ratio) * 100;
      const pos = Math.min(1, Math.abs(rail.scrollLeft) / max);
      thumb.style.width = w + '%';
      thumb.style.right = (pos * (100 - w)) + '%';
    };
    rail.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    new ResizeObserver(update).observe(rail);
    update();
  }
  $$('.rail, .gal-track').forEach(initRail);

  /* sheets */
  function openSheet(id) {
    const s = document.getElementById(id); if (!s) return;
    $$('.sheet.open').forEach(x => x.classList.remove('open'));
    s.classList.add('open'); s.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sheet-open');
  }
  function closeSheets() {
    $$('.sheet.open').forEach(x => { x.classList.remove('open'); x.setAttribute('aria-hidden', 'true'); });
    document.body.classList.remove('sheet-open');
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-sheet-open]');
    if (o) { e.preventDefault(); openSheet(o.dataset.sheetOpen); return; }
    if (e.target.closest('[data-sheet-close]')) closeSheets();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheets(); closeChat(); } });

  /* category sheet tabs */
  $$('.cats-side button').forEach(b => b.addEventListener('click', () => {
    $$('.cats-side button').forEach(x => x.classList.toggle('on', x === b));
    $$('.cats-panel').forEach(p => p.classList.toggle('on', p.id === b.dataset.tab));
  }));


  /* جعبه جستجو: وقتی فوکوس دارد یا متنی در آن هست، متن راهنمای چرخان پنهان شود */
  (function () {
    const f = $('.search'), i = $('#q'); if (!f || !i) return;
    const sync = () => f.classList.toggle('has-val', i.value !== '');
    ['input', 'change', 'keyup', 'blur'].forEach(ev => i.addEventListener(ev, sync)); sync();
    window.addEventListener('pageshow', sync);
  })();

  /* rotating search placeholder */
  const rot = $('#rot');
  if (rot && FAMO.rot && FAMO.rot.length > 1) {
    let i = 0;
    setInterval(() => {
      rot.classList.add('out');
      setTimeout(() => { i = (i + 1) % FAMO.rot.length; rot.textContent = FAMO.rot[i]; rot.classList.remove('out'); }, 350);
    }, 2600);
  }

  /* favourites (device storage) */
  const FAV = 'famo_fav';
  const favs = () => { try { return JSON.parse(localStorage.getItem(FAV) || '[]'); } catch (e) { return []; } };
  const saveFavs = a => { try { localStorage.setItem(FAV, JSON.stringify(a)); } catch (e) {} };
  function paintHearts(root) { const f = favs(); $$('.heart', root).forEach(h => h.classList.toggle('on', f.includes(+h.dataset.id))); }
  paintHearts(document);
  document.addEventListener('click', e => {
    const h = e.target.closest('.heart'); if (!h) return;
    e.preventDefault();
    let f = favs(); const id = +h.dataset.id;
    if (f.includes(id)) { f = f.filter(x => x !== id); toast('از علاقه‌مندی‌ها حذف شد'); }
    else { f.push(id); toast('به علاقه‌مندی‌ها اضافه شد', { href: base + '/favorites', text: 'مشاهده' }); }
    saveFavs(f); paintHearts(document);
    if (document.body.classList.contains('page-fav')) h.closest('.card').remove();
  });

  /* back to top with progress ring */
  const bt = $('.backtop');
  if (bt) {
    const bar = $('.bar', bt), len = 138.2;
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      const p = h > 0 ? scrollY / h : 0;
      bt.classList.toggle('show', scrollY > 600);
      bar.style.strokeDashoffset = len - len * p;
    };
    addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
    bt.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* cart badge */
  function setBadge(n) {
    $$('.cart-badge').forEach(b => { b.dataset.count = n; b.textContent = faNum(n); b.classList.add('bump'); setTimeout(() => b.classList.remove('bump'), 260); });
  }
  window.famoBadge = setBadge;



  /* ---------- PWA: سرویس‌ورکر + نوتیفیکیشن نصب برنامه ---------- */
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register(base + '/sw.js').catch(() => {}));
  (function () {
    const ib = document.getElementById('ib'), openers = $$('[data-install-open]');
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (standalone) { openers.forEach(b => b.hidden = true); return; }
    if (!ib) return;
    const head = $('.ib-head', ib), note = $('.ib-note', ib), webBtn = $('[data-web]', ib);
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    const hasStores = ib.querySelectorAll('.ib-opt:not([data-web])').length > 0;
    let dp = null;
    const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const LSset = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
    const SS = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
    const SSset = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; });
    addEventListener('appinstalled', () => { LSset('famo_installed', '1'); hide(); openers.forEach(b => b.hidden = true); });
    const setOpen = v => { ib.classList.toggle('open', v); head.setAttribute('aria-expanded', v ? 'true' : 'false'); };
    function show(expand) { ib.classList.add('show'); ib.setAttribute('aria-hidden', 'false'); setOpen(!!expand); }
    function hide() { ib.classList.remove('show', 'open'); ib.setAttribute('aria-hidden', 'true'); head.setAttribute('aria-expanded', 'false'); note.hidden = true; }
    head.addEventListener('click', e => { if (e.target.closest('.ib-x')) return; setOpen(!ib.classList.contains('open')); });
    head.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === head) { e.preventDefault(); setOpen(!ib.classList.contains('open')); } });
    $('.ib-x', ib).addEventListener('click', e => {
      e.stopPropagation(); hide();
      const n = (+LS('famo_ib_dis') || 0) + 1; LSset('famo_ib_dis', n);
      if (n >= 4) { LSset('famo_ib_until', Date.now() + 14 * 864e5); LSset('famo_ib_dis', 0); }
    });
    webBtn.addEventListener('click', () => {
      if (dp) { dp.prompt(); dp.userChoice.then(c => { dp = null; if (c.outcome === 'accepted') hide(); }).catch(() => {}); return; }
      note.textContent = ios ? 'در مرورگر Safari روی دکمه «اشتراک‌گذاری» (مربع با فلش رو به بالا) بزنید و گزینه «Add to Home Screen» را انتخاب کنید.'
        : 'مرورگر شما نصب مستقیم را پشتیبانی نمی‌کند. از منوی مرورگر گزینه «Install app» یا «Add to Home screen» را بزنید.';
      note.hidden = false;
    });
    openers.forEach(b => b.addEventListener('click', e => { e.preventDefault(); show(true); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ib.classList.contains('show')) hide(); });

    // نمایش خودکار: یک بار بعد از ۲۰ ثانیه حضور و یک بار بعد از ۱.۵ دقیقه (در هر نشست)
    if (document.body.classList.contains('checkout') || document.body.classList.contains('loginpage') || LS('famo_installed') === '1' || (+LS('famo_ib_until') || 0) > Date.now()) return;
    let t0 = +SS('famo_t0'); if (!t0) { t0 = Date.now(); SSset('famo_t0', t0); }
    [[20000, 'famo_ib1'], [90000, 'famo_ib2']].forEach(([ms, key]) => {
      if (SS(key)) return;
      setTimeout(() => {
        if (SS(key) || ib.classList.contains('show') || document.hidden) return;
        if (!(dp || ios || hasStores)) return;
        SSset(key, '1'); show(false);
      }, Math.max(0, t0 + ms - Date.now()));
    });
  })();

  /* ---------- page-transition skeletons + top progress bar ---------- */
  const SKC = () => '<div class="sk-card"><span class="sk sk-img"></span><div class="sk-txt"><span class="sk sk-l w90"></span><span class="sk sk-l w50"></span><span class="sk sk-l lg w40"></span></div></div>';
  const rep = (n, f) => Array.from({ length: n }, f).join('');
  const SK = {
    home: () => '<div class="sk sk-hero"></div><div class="sk-circles">' + rep(5, () => '<div><span class="sk sk-c"></span><span class="sk sk-l w60"></span></div>') + '</div>' +
      rep(2, () => '<div class="sk-pad" style="margin:34px 0 14px;display:flex;justify-content:space-between"><span class="sk sk-l lg w30"></span><span class="sk sk-l w30"></span></div><div class="sk-rail">' + rep(4, SKC) + '</div>'),
    shop: () => '<div class="sk-pad" style="padding-top:16px;display:flex;gap:10px;align-items:baseline"><span class="sk sk-l lg w40"></span></div><div class="sk-pad" style="display:flex;gap:10px;padding-top:14px"><span class="sk" style="flex:1;height:62px;border-radius:20px"></span><span class="sk" style="flex:1;height:62px;border-radius:20px"></span></div><div class="sk-grid">' + rep(6, SKC) + '</div>',
    pdp: () => '<div class="sk-gal" style="padding-top:6px"><span class="sk"></span><span class="sk"></span></div><div class="sk-pad" style="margin-top:22px;display:flex;flex-direction:column;gap:16px"><span class="sk sk-l lg w80"></span><span class="sk sk-l lg w40"></span><div style="display:flex;flex-direction:column;gap:10px;margin-top:6px"><span class="sk sk-l w30"></span><div class="sk-opts"><span class="sk"></span><span class="sk"></span><span class="sk"></span></div></div><div style="display:flex;flex-direction:column;gap:10px"><span class="sk sk-l w30"></span><div class="sk-opts sq"><span class="sk"></span><span class="sk"></span><span class="sk"></span><span class="sk"></span></div></div><span class="sk sk-l w90"></span><span class="sk sk-l w80"></span></div>',
    list: () => '<div class="sk-pad" style="padding-top:18px"><span class="sk sk-l lg w40"></span></div>' + rep(4, () => '<div class="sk-row"><span class="sk"></span><div><span class="sk sk-l w80"></span><span class="sk sk-l w50"></span><span class="sk sk-l lg w40" style="margin-top:auto"></span></div></div>'),
  };
  const bar = document.createElement('div'); bar.id = 'navbar'; bar.innerHTML = '<i></i>'; document.body.appendChild(bar);
  let skTimer = null;
  function kindOf(u) {
    let p = u.pathname; if (base && p.startsWith(base)) p = p.slice(base.length);
    const segs = p.replace(/^\/+|\/+$/g, '').split('/'); p = segs.find(s => ['shop','category','favorites','p'].includes(s)) || (segs.length > 1 ? 'x' : '');
    return p === '' ? 'home' : (p === 'shop' || p === 'favorites') ? 'shop' : p === 'p' ? 'pdp' : 'list';
  }
  function stopNav() {
    clearTimeout(skTimer); document.body.classList.remove('nav-loading'); bar.classList.remove('run'); bar.firstChild.style.transition = 'none'; bar.firstChild.style.width = '0';
    const old = document.querySelector('.nav-sk'); if (old) old.remove();
  }
  function startNav(u) {
    stopNav();
    void bar.offsetWidth; bar.firstChild.style.transition = ''; bar.firstChild.style.width = ''; bar.classList.add('run');
    skTimer = setTimeout(() => {
      const main = document.querySelector('main'); if (!main) return;
      const d = document.createElement('div'); d.className = 'nav-sk'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = SK[kindOf(u)]();
      main.insertAdjacentElement('beforebegin', d); document.body.classList.add('nav-loading'); window.scrollTo(0, 0);
    }, 140);
  }
  window.famoNav = function (url) { try { startNav(new URL(url, location.href)); } catch (e) {} location.href = url; };
  window.addEventListener('pageshow', e => { if (e.persisted) stopNav(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-nosk')) return;
    let u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    if (u.pathname.indexOf(base + '/admin') === 0 || u.pathname.indexOf(base + '/uploads') === 0 || /\/logout\/?$/.test(u.pathname)) return;
    startNav(u);
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!(f instanceof HTMLFormElement) || e.defaultPrevented || (f.method || 'get').toLowerCase() !== 'get' || f.hasAttribute('data-nosk')) return;
    try { startNav(new URL(f.action || location.href, location.href)); } catch (_) {}
  });

  /* load more (shop) */
  const more = $('#load-more');
  if (more) more.addEventListener('click', async () => {
    more.disabled = true;
    const gridEl = $('#grid'); const ph = document.createElement('div'); ph.style.display = 'contents'; ph.innerHTML = SKC().repeat(4); gridEl.appendChild(ph);
    const u = new URL(location.href); u.searchParams.set('page', more.dataset.next); u.searchParams.set('ajax', '1');
    const r = await fetch(u).then(r => r.json()).catch(() => null);
    more.disabled = false; ph.remove();
    if (!r) return toast('خطا در بارگذاری');
    const g = $('#grid'); const tmp = document.createElement('div'); tmp.innerHTML = r.html;
    [...tmp.children].forEach(c => g.appendChild(c));
    watchImages(g); paintHearts(g);
    if (r.more) more.dataset.next = +more.dataset.next + 1; else more.parentElement.remove();
  });

  /* chat */
  const chat = $('#chat'), fab = $('.chat-fab');
  function closeChat() { if (!chat) return; chat.classList.remove('open'); chat.setAttribute('aria-hidden', 'true'); fab && fab.setAttribute('aria-expanded', 'false'); }
  if (chat && fab) {
    const body = $('#chat-body'), form = $('#chat-form'), input = form.m;
    const add = (t, cls, link) => {
      const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = t;
      if (link) { const a = document.createElement('a'); a.className = 'mlink'; a.href = link.href; a.textContent = link.title; d.appendChild(document.createElement('br')); d.appendChild(a); }
      body.appendChild(d); body.scrollTop = body.scrollHeight; return d;
    };
    fab.addEventListener('click', () => { chat.classList.add('open'); chat.setAttribute('aria-hidden', 'false'); fab.setAttribute('aria-expanded', 'true'); setTimeout(() => input.focus(), 350); });
    $('[data-chat-close]').addEventListener('click', closeChat);
    async function send(text) {
      text = text.trim(); if (!text) return;
      add(text, 'me'); input.value = '';
      const t = document.createElement('div'); t.className = 'msg bot typing'; t.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(t); body.scrollTop = body.scrollHeight;
      const r = await api('chat', { m: text });
      await new Promise(r => setTimeout(r, 450));
      t.remove();
      add(r.answer || r.error || 'خطا در دریافت پاسخ', 'bot', r.link);
    }
    form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    $$('.chat-chips button').forEach(b => b.addEventListener('click', () => send(b.textContent)));
  }
})();
