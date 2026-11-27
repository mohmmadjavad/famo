/* پنل مدیریت — نسخه نمایشی (بدون ذخیره‌سازی) */
(function () {
  'use strict';
  function toast(msg) {
    let t = document.getElementById('demo-toast');
    if (!t) { t = document.createElement('div'); t.id = 'demo-toast'; t.style.cssText = 'position:fixed;inset-inline:16px;bottom:20px;margin:auto;max-width:420px;background:#000;color:#fff;padding:14px 18px;border-radius:16px;z-index:999;font-size:14px;font-weight:600;text-align:center;transition:.3s;opacity:0;transform:translateY(12px);pointer-events:none'; document.body.appendChild(t); }
    t.textContent = msg; t.style.opacity = 1; t.style.transform = 'none'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = 0; t.style.transform = 'translateY(12px)'; }, 2600);
  }
  document.addEventListener('submit', e => {
    const f = e.target; e.preventDefault(); e.stopImmediatePropagation();
    if (f.classList.contains('lbox')) { location.href = 'index.html'; return; }
    toast('این نسخه نمایشی است؛ تغییرات ذخیره نمی‌شود.');
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div'); bar.textContent = 'نسخه نمایشی پنل مدیریت — داده‌ها نمونه هستند و ذخیره نمی‌شوند';
    bar.style.cssText = 'background:#fff4d6;color:#8a5a00;text-align:center;font-size:12.5px;font-weight:700;padding:7px 10px;position:relative;z-index:35'; document.body.insertBefore(bar, document.body.firstChild);
    const l = document.querySelector('.lbox'); if (l) { const p = document.createElement('p'); p.style.cssText = 'margin:0;text-align:center;color:#8a5a00;background:#fff4d6;border-radius:12px;padding:10px;font-size:13px;font-weight:600'; p.textContent = 'نسخه نمایشی: هر نام کاربری و رمزی پذیرفته می‌شود.'; l.insertBefore(p, l.querySelector('label')); }
  });
})();
