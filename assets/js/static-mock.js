/* FAMO — نسخه نمایشی استاتیک: جایگزین بک‌اند با localStorage (فقط برای نمایش رابط کاربری) */
(function () {
  'use strict';
  const ROOT = (window.FAMO && FAMO.base) || '.';
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const _fetch = window.fetch.bind(window);
  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const en = v => String(v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const money = n => fa(Number(n).toLocaleString('en-US'));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const STATUS = { pending: 'در انتظار پرداخت', paid: 'پرداخت شده', preparing: 'در حال آماده‌سازی', shipped: 'ارسال شده', delivered: 'تحویل داده شده', canceled: 'لغو شده' };
  let DATA = null;
  async function load() { if (!DATA) DATA = await (await _fetch(ROOT + '/assets/data/catalog.json')).json(); return DATA; }

  /* ---------- state ---------- */
  const cart = () => LS.get('famo_s_cart', {});
  const user = () => LS.get('famo_s_user', null);
  const orders = () => LS.get('famo_s_orders', []);
  const count = () => Object.values(cart()).reduce((a, b) => a + (+b || 0), 0);
  function badge() { const n = count(); $$('.cart-badge').forEach(b => { b.dataset.count = n; b.textContent = fa(n); }); }
  function saveCart(c) { LS.set('famo_s_cart', c); badge(); }
  function vIndex() { const m = {}; Object.values(DATA.products).forEach(p => p.variants.forEach(v => m[v.id] = { p, v })); return m; }
  function cartItems() {
    const vi = vIndex(), out = [];
    Object.entries(cart()).forEach(([id, q]) => { const x = vi[id]; if (!x) return; const qty = Math.min(+q, x.v.stock); if (qty > 0) out.push({ vid: +id, p: x.p, v: x.v, qty, line: qty * x.p.price }); });
    return out;
  }
  function totals(items) { const sub = items.reduce((a, i) => a + i.line, 0); const ship = sub <= 0 ? 0 : (DATA.free > 0 && sub >= DATA.free ? 0 : DATA.shipping); return { sub, ship, total: sub + ship }; }
  const pUrl = p => ROOT + '/p/' + p.id + '-' + p.slug + '/';

  /* ---------- Jalali ---------- */
  function g2j(gy, gm, gd) {
    const g = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], gy2 = gm > 2 ? gy + 1 : gy;
    let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g[gm - 1];
    let jy = -1595 + 33 * Math.floor(days / 12053); days %= 12053; jy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    let jm, jd; if (days < 186) { jm = 1 + Math.floor(days / 31); jd = 1 + days % 31; } else { jm = 7 + Math.floor((days - 186) / 30); jd = 1 + (days - 186) % 30; }
    return [jy, jm, jd];
  }
  function jdate(iso) { const d = new Date(iso), [y, m, dd] = g2j(d.getFullYear(), d.getMonth() + 1, d.getDate()); const p = n => String(n).padStart(2, '0'); return fa(y + '/' + p(m) + '/' + p(dd) + ' - ' + p(d.getHours()) + ':' + p(d.getMinutes())); }

  /* ---------- mock API ---------- */
  const normMobile = v => { let m = en(v).replace(/\D/g, ''); if (m.startsWith('0098')) m = m.slice(4); else if (m.startsWith('98')) m = m.slice(2); if (m.startsWith('9') && m.length === 10) m = '0' + m; return /^09\d{9}$/.test(m) ? m : null; };
  const normText = s => en(String(s).toLowerCase()).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const STOP = new Set('و یا به از در که را با این آن من چه چی چطور چگونه آیا برای است هست میشه می شه کنم کنیم دارید دارین یه یک هم ها تا بر رو'.split(' '));
  function chat(msg) {
    const n = normText(msg); if (!n) return { answer: 'سؤالتون رو بنویسید تا کمکتون کنم.' };
    const mo = n.match(/fm\s*-?\s*(\d{5,8})/i);
    if (mo) {
      const code = 'FM-' + mo[1], o = orders().find(x => x.code === code);
      if (o) return { answer: 'وضعیت سفارش ' + code + ': ' + STATUS[o.status], link: { title: 'مشاهده سفارش', href: ROOT + '/order/?c=' + code } };
      return { answer: user() ? 'سفارشی با این کد در حساب شما پیدا نشد.' : 'برای پیگیری سفارش ابتدا وارد حساب کاربری شوید.', link: user() ? null : { title: 'ورود به حساب', href: ROOT + '/login/?next=orders/' } };
    }
    if (/^(سلام|درود|hi|hello|وقت بخیر|صبح بخیر|عصر بخیر)(\s|$)/.test(n) && n.length < 25) return { answer: 'سلام، به FAMO خوش آمدید. چه کمکی از من برمیاد؟' };
    const tokens = n.split(' ').filter(t => t.length > 1 && !STOP.has(t));
    let best = null, bs = 0;
    DATA.faqs.forEach(f => {
      let s = 0;
      f.keywords.split(/[,،\n]+/).forEach(k => { k = normText(k); if (k && n.includes(k)) s += k.includes(' ') ? 5 : 3; });
      const qt = normText(f.question).split(' ').filter(t => t.length > 1 && !STOP.has(t));
      s += tokens.filter(t => qt.includes(t)).length;
      if (s > bs) { bs = s; best = f; }
    });
    if (best && bs >= 3) return { answer: best.answer };
    return { answer: 'متأسفانه پاسخ این سؤال رو هنوز ندارم.' + (DATA.phone ? '\nمی‌تونید با شماره ' + DATA.phone + ' تماس بگیرید.' : '') + '\nمی‌تونید سؤال رو با کلمات دیگه‌ای بپرسید.' };
  }
  async function cardsFor(ids) {
    const html = await (await _fetch(ROOT + '/shop/')).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return ids.map(id => $('.card[data-id="' + id + '"]', doc)).filter(Boolean).map(c => c.outerHTML).join('');
  }
  function seedOrders(mobile) {
    if (orders().length) return;
    const ps = Object.values(DATA.products), mk = (k, st, days) => {
      const p = ps[k], v = p.variants.find(x => x.stock > 0) || p.variants[0], sub = p.price, ship = sub >= DATA.free ? 0 : DATA.shipping;
      return { code: 'FM-' + (482000 + k * 53), status: st, created: new Date(Date.now() - days * 864e5).toISOString(), items: [{ id: p.id, name: p.name, thumb: p.thumb, size: v.size, color: v.color, price: p.price, qty: 1 }], sub, ship, total: sub + ship,
        name: 'کاربر نمونه', mobile, province: 'تهران', city: 'تهران', address: 'خیابان نمونه، کوچه سوم، پلاک ۱۲، واحد ۴', postal: '1234567890', ref: String(90123400 + k), track: st === 'shipped' ? '240012345678' : '' };
    };
    LS.set('famo_s_orders', [mk(3, 'shipped', 2), mk(10, 'delivered', 12)]);
  }
  async function api(name, init, url) {
    await load();
    const fd = init && init.body instanceof FormData ? init.body : new FormData(), g = k => fd.get(k);
    if (name === 'cart') {
      const vi = vIndex(), vid = +g('variant'), op = g('op'), qty = +g('qty') || 1, c = cart(), x = vi[vid];
      if (op === 'add') { if (!x) return { ok: false, error: 'این محصول موجود نیست.' }; const nw = (c[vid] || 0) + Math.max(1, qty); if (nw > x.v.stock) return { ok: false, error: 'موجودی این مدل کافی نیست.' }; c[vid] = nw; }
      else if (op === 'set') { if (qty <= 0) delete c[vid]; else if (x && qty <= x.v.stock) c[vid] = qty; else return { ok: false, error: 'موجودی کافی نیست.' }; }
      else if (op === 'remove') delete c[vid];
      saveCart(c); return { ok: true, count: count() };
    }
    if (name === 'otp') {
      const mob = normMobile(g('mobile') || ''); if (!mob) return { ok: false, error: 'شماره موبایل معتبر نیست.' };
      if (g('step') === 'send') return { ok: true, debug_code: '12345' };
      if (en(g('code') || '') !== '12345') return { ok: false, error: 'کد وارد شده صحیح نیست. (در نسخه نمایشی کد همیشه ۱۲۳۴۵ است)' };
      const prev = user(); LS.set('famo_s_user', { mobile: mob, name: prev && prev.mobile === mob ? prev.name : '' }); seedOrders(mob);
      const next = new URLSearchParams(location.search).get('next');
      return { ok: true, next: ROOT + '/' + (next || 'account/') };
    }
    if (name === 'chat') return chat(g('m') || '');
    if (name === 'products') { const ids = (new URL(url, location.href).searchParams.get('ids') || '').split(',').map(Number); return { html: await cardsFor(ids) }; }
    return { ok: false };
  }
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const m = url.match(/\/api\/([a-z_]+)/);
    if (m) return api(m[1], init, url).then(obj => new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    return _fetch(input, init);
  };

  /* ---------- pages ---------- */
  function needLogin(next) { if (!user()) { location.replace(ROOT + '/login/?next=' + encodeURIComponent(next)); return true; } return false; }
  function renderCart() {
    const root = $('#cart-root'), items = cartItems();
    if (!items.length) { root.innerHTML = '<div class="empty"><p>سبد خرید شما خالی است.</p><a class="btn btn-black" href="' + ROOT + '/shop/">مشاهده محصولات</a></div>'; return; }
    const t = totals(items), free = DATA.free;
    const note = free > 0 ? (t.sub < free ? '<div class="ship-note">با ' + money(free - t.sub) + ' تومان خرید بیشتر، ارسال رایگان می‌شود.</div>' : '<div class="ship-note">ارسال این سفارش رایگان است.</div>') : '';
    root.innerHTML = note + items.map(i => '<div class="citem" data-v="' + i.vid + '"><a class="th ph loaded" href="' + pUrl(i.p) + '"><img src="' + ROOT + '/' + i.p.thumb + '" alt=""></a><div class="meta"><h3><a href="' + pUrl(i.p) + '">' + esc(i.p.name) + '</a></h3>'
      + '<div class="opts">' + (i.v.color ? '<span><i style="background:' + esc(i.v.hex || '#ccc') + '"></i>' + esc(i.v.color) + '</span>' : '') + (i.v.size ? '<span>سایز ' + esc(i.v.size) + '</span>' : '') + '</div>'
      + '<div class="row"><div class="qty"><button data-d="1" aria-label="افزایش"><svg class="ic"><use href="#i-plus"/></svg></button><span>' + fa(i.qty) + '</span><button data-d="-1" aria-label="کاهش"><svg class="ic"><use href="#i-minus"/></svg></button></div><div class="price"><strong>' + money(i.line) + '</strong><small>تومان</small></div></div></div>'
      + '<button class="rm" data-rm aria-label="حذف"><svg class="ic"><use href="#i-trash"/></svg></button></div>').join('')
      + '<div class="summary"><div class="r"><span>جمع کالاها</span><span>' + money(t.sub) + ' تومان</span></div><div class="r"><span>هزینه ارسال</span>' + (t.ship ? '<span>' + money(t.ship) + ' تومان</span>' : '<span class="free">رایگان</span>') + '</div>'
      + '<div class="r t"><span>مبلغ قابل پرداخت</span><span>' + money(t.total) + ' تومان</span></div><a class="btn btn-black btn-block" href="' + ROOT + '/checkout/">ادامه و ثبت سفارش</a></div>';
    $$('.citem', root).forEach(el => {
      const v = +el.dataset.v, q = +en($('.qty span', el).textContent);
      $$('.qty button', el).forEach(b => b.addEventListener('click', async () => { const r = await api('cart', { body: mkfd({ op: 'set', variant: v, qty: q + +b.dataset.d }) }); if (r.ok) renderCart(); else window.famoToast && famoToast(r.error); }));
      $('[data-rm]', el).addEventListener('click', () => { const c = cart(); delete c[v]; saveCart(c); renderCart(); });
    });
  }
  function mkfd(o) { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.append(k, v)); return f; }
  function checkout() {
    if (needLogin('checkout/')) return;
    const items = cartItems(); if (!items.length) { location.replace(ROOT + '/cart/'); return; }
    const t = totals(items), form = $('#wiz'), prof = LS.get('famo_s_profile', {});
    $('#r-count').textContent = fa(items.reduce((a, i) => a + i.qty, 0)) + ' کالا';
    $('#r-thumbs').innerHTML = items.slice(0, 5).map(i => '<span><img src="' + ROOT + '/' + i.p.thumb + '" alt=""></span>').join('');
    $('#r-ship').textContent = t.ship ? money(t.ship) + ' تومان' : 'رایگان'; $('#r-total').textContent = money(t.total) + ' تومان';
    ['name', 'province', 'city', 'address', 'postal'].forEach(k => { if (prof[k] && form[k] && !form[k].value) form[k].value = prof[k]; });
    form.submit = function () {
      const f = k => (form[k] ? form[k].value.trim() : ''), u = user(), code = 'FM-' + (100000 + Math.floor(Math.random() * 899999));
      const o = { code, status: 'paid', created: new Date().toISOString(), sub: t.sub, ship: t.ship, total: t.total, name: f('name'), mobile: u.mobile, province: f('province'), city: f('city'), address: f('address'), postal: en(f('postal')), note: f('note'),
        ref: String(Math.floor(10000000 + Math.random() * 89999999)), track: '', items: items.map(i => ({ id: i.p.id, name: i.p.name, thumb: i.p.thumb, size: i.v.size, color: i.v.color, price: i.p.price, qty: i.qty })) };
      const os = orders(); os.unshift(o); LS.set('famo_s_orders', os);
      LS.set('famo_s_profile', { name: o.name, province: o.province, city: o.city, address: o.address, postal: o.postal });
      LS.del('famo_s_cart'); location.href = ROOT + '/order/?c=' + code + '&ok=1';
    };
  }
  function renderOrders() {
    if (needLogin('orders/')) return;
    const list = orders(), root = $('#orders-root');
    if (!list.length) { root.innerHTML = '<div class="empty"><p>هنوز سفارشی ثبت نکرده‌اید.</p><a class="btn btn-black" href="' + ROOT + '/shop/">شروع خرید</a></div>'; return; }
    root.innerHTML = '<div class="olist">' + list.map(o => '<a href="' + ROOT + '/order/?c=' + o.code + '"><span><b>' + fa(o.code) + '</b><small>' + jdate(o.created) + '</small></span><span style="text-align:end"><span class="status ' + o.status + '">' + STATUS[o.status] + '</span><small>' + money(o.total) + ' تومان</small></span></a>').join('') + '</div>';
  }
  function renderOrder() {
    if (needLogin('orders/')) return;
    const qs = new URLSearchParams(location.search), o = orders().find(x => x.code === qs.get('c')), root = $('#order-root');
    if (!o) { root.innerHTML = '<div class="empty"><p>سفارش پیدا نشد.</p><a class="btn btn-black" href="' + ROOT + '/orders/">سفارش‌های من</a></div>'; return; }
    $('#o-title').textContent = 'سفارش ' + fa(o.code);
    const flow = [['paid', 'پرداخت'], ['preparing', 'آماده‌سازی'], ['shipped', 'ارسال'], ['delivered', 'تحویل']], cur = flow.findIndex(f => f[0] === o.status);
    const steps = o.status === 'canceled' ? '<div class="notice err">این سفارش لغو شده است.</div>' : '<div class="steps" style="margin-top:22px">' + flow.map((f, i) => '<div class="' + (i <= cur ? 'done' : '') + '"><i>' + (i <= cur ? '<svg class="ic"><use href="#i-check"/></svg>' : '') + '</i>' + f[1] + '</div>').join('') + '</div>';
    root.innerHTML = (qs.get('ok') ? '<div class="notice" style="margin:0 0 6px">پرداخت با موفقیت انجام شد. از خرید شما سپاسگزاریم. (نسخه نمایشی — پرداخت واقعی انجام نشده است)</div>' : '') + steps
      + (o.track ? '<div class="card-box"><b>کد رهگیری مرسوله</b><p style="direction:ltr;text-align:right;font-weight:700;letter-spacing:.05em">' + esc(o.track) + '</p></div>' : '')
      + '<div class="card-box">' + o.items.map(i => '<div class="citem" style="padding-top:0"><div class="th ph loaded" style="width:64px"><img src="' + ROOT + '/' + i.thumb + '" alt=""></div><div class="meta"><h3>' + esc(i.name) + '</h3><div class="opts">' + esc((i.color + ' ' + (i.size ? '· سایز ' + i.size : '')).trim()) + '<span>' + fa(i.qty) + ' عدد</span></div></div><div class="price"><strong>' + money(i.price * i.qty) + '</strong></div></div>').join('')
      + '<div class="summary" style="margin:0"><div class="r"><span>جمع کالاها</span><span>' + money(o.sub) + '</span></div><div class="r"><span>ارسال</span><span>' + (o.ship ? money(o.ship) : 'رایگان') + '</span></div><div class="r t"><span>مبلغ کل (تومان)</span><span>' + money(o.total) + '</span></div></div></div>'
      + '<div class="card-box"><b>آدرس تحویل</b><p style="color:#555;margin-top:6px">' + esc(o.name) + ' — ' + fa(o.mobile) + '<br>' + esc(o.province + '، ' + o.city + '، ' + o.address) + '<br>کد پستی: ' + fa(o.postal) + '</p><p style="margin-top:10px;color:var(--mute);font-size:13px">شماره پیگیری پرداخت: ' + fa(o.ref) + '</p></div>';
  }
  function account() {
    if (needLogin('account/')) return;
    const u = user(); $('#acc-mobile').value = fa(u.mobile); $('#acc-name').value = u.name || ''; $('#acc-ocount').textContent = fa(orders().length) + ' سفارش ثبت‌شده';
    $('#acc-form').addEventListener('submit', e => { e.preventDefault(); u.name = $('#acc-name').value.trim(); LS.set('famo_s_user', u); window.famoToast && famoToast('اطلاعات ذخیره شد'); });
    $('#acc-logout').addEventListener('click', e => { e.preventDefault(); LS.del('famo_s_user'); location.href = ROOT + '/'; });
  }
  function shop() {
    const grid = $('#grid'); if (!grid || !$('.fbar')) return;
    const qs = new URLSearchParams(location.search), st = { sort: qs.get('sort') || 'new', min: 0, max: 0, sizes: [], instock: false, sale: qs.get('sale') === '1', q: normText(qs.get('q') || '') };
    const cards = $$('.card', grid), SORTS = { new: 'جدیدترین', cheap: 'ارزان‌ترین', exp: 'گران‌ترین', disc: 'بیشترین تخفیف' };
    const pct = p => p.old > p.price ? 1 - p.price / p.old : 0;
    const empty = document.createElement('div'); empty.className = 'empty'; empty.style.display = 'none'; empty.innerHTML = '<p>محصولی با این مشخصات پیدا نشد.</p>'; grid.after(empty);
    function apply() {
      let l = cards.map(c => ({ c, p: DATA.products[c.dataset.id] })).filter(x => x.p);
      const vis = l.filter(({ p }) => (!st.q || normText(p.name).includes(st.q)) && (!st.min || p.price >= st.min) && (!st.max || p.price <= st.max) && (!st.sizes.length || p.variants.some(v => v.stock > 0 && st.sizes.includes(v.size))) && (!st.instock || p.stock > 0) && (!st.sale || p.old > p.price));
      const cmp = { new: (a, b) => b.p.id - a.p.id, cheap: (a, b) => a.p.price - b.p.price, exp: (a, b) => b.p.price - a.p.price, disc: (a, b) => pct(b.p) - pct(a.p) || b.p.id - a.p.id }[st.sort] || ((a, b) => b.p.id - a.p.id);
      const set = new Set(vis); vis.sort(cmp); vis.forEach(x => grid.appendChild(x.c)); cards.forEach(c => { c.style.display = set.has(l.find(x => x.c === c)) ? '' : 'none'; });
      const cnt = $('.page-title span'); if (cnt) cnt.textContent = fa(vis.length) + ' کالا';
      empty.style.display = vis.length ? 'none' : ''; grid.style.display = vis.length ? '' : 'none';
      const fc = (st.min > 0 || st.max > 0 ? 1 : 0) + st.sizes.length + (st.instock ? 1 : 0) + (st.sale ? 1 : 0), fb = $('.fbar button:nth-child(2) b'); if (fb) { let c = $('.cnt', fb); if (fc && !c) { c = document.createElement('span'); c.className = 'cnt'; fb.appendChild(c); } if (c) { c.textContent = fa(fc); c.style.display = fc ? '' : 'none'; } }
      const sm = $('.fbar button:first-child small'); if (sm) sm.textContent = SORTS[st.sort] || SORTS.new;
      $$('#sheet-sort input').forEach(i => { i.checked = (new URL(i.dataset.href, location.href).searchParams.get('sort') || 'new') === st.sort; });
    }
    const closeSheet = () => { const o = $('.overlay'); o && o.click(); };
    window.famoNav = function (url) { const u = new URL(url, location.href); if (u.pathname === location.pathname) { st.sort = u.searchParams.get('sort') || 'new'; apply(); closeSheet(); } else location.href = url; };
    const form = $('#sheet-filter form');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault(); const fd = new FormData(form);
        st.min = +en(fd.get('min') || 0) || 0; st.max = +en(fd.get('max') || 0) || 0; st.sizes = fd.getAll('size'); st.instock = !!fd.get('instock'); st.sale = !!fd.get('sale'); apply(); closeSheet();
      }, true);
      const reset = $('.sheet-foot .btn-soft', form);
      reset && reset.addEventListener('click', e => { e.preventDefault(); form.reset(); st.min = st.max = 0; st.sizes = []; st.instock = st.sale = false; st.q = ''; apply(); closeSheet(); });
      if (st.sale) { const s = form.elements.sale; s && (s.checked = true); }
    }
    apply();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    badge(); await load();
    if ($('#cart-root')) renderCart();
    if ($('#wiz')) checkout();
    if ($('#orders-root')) renderOrders();
    if ($('#order-root')) renderOrder();
    if ($('#acc-form')) account();
    if ($('#f1') && $('#f2') && user()) location.replace(ROOT + '/account/');
    shop();
  });
})();
