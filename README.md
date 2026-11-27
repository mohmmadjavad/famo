# FAMO — نسخه نمایشی استاتیک

این نسخه فقط برای **نمایش رابط کاربری** به مشتری است و هیچ بک‌اندی ندارد.

## انتشار روی GitHub Pages
1. یک ریپازیتوری جدید در GitHub بسازید (مثلاً `famo-demo`).
2. محتوای همین پوشه را در ریشه‌ی ریپازیتوری قرار دهید و push کنید:
   ```bash
   git init && git add . && git commit -m "FAMO demo"
   git branch -M main
   git remote add origin https://github.com/USER/famo-demo.git
   git push -u origin main
   ```
   (آپلود از مرورگر GitHub در هر بار فقط ۱۰۰ فایل می‌پذیرد؛ از git یا GitHub Desktop استفاده کنید.)
3. در ریپازیتوری: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
4. بعد از چند دقیقه سایت روی `https://USER.github.io/famo-demo/` بالا می‌آید.

## راهنمای نمایش
- **ورود مشتری:** هر شماره موبایلی بنویسید؛ کد تأیید همیشه `12345` است (روی صفحه هم نشان داده می‌شود).
- **پنل مدیریت:** `/admin/login.html` — هر نام کاربری و رمزی پذیرفته می‌شود. داده‌ها نمونه‌اند و ذخیره نمی‌شوند.
- سبد خرید، سفارش‌ها، علاقه‌مندی‌ها و حساب کاربری در مرورگر خود بازدیدکننده (`localStorage`) نگه داشته می‌شوند. پرداخت واقعی انجام نمی‌شود.
- جستجو، مرتب‌سازی و فیلتر محصولات سمت مرورگر انجام می‌شود. چت‌بات با همان منطق سایت اصلی به سوالات متداول پاسخ می‌دهد.
- قابلیت نصب (PWA) و صفحه آفلاین فعال است (GitHub Pages روی HTTPS است).
- صفحات `noindex` هستند تا نسخه نمایشی در گوگل ایندکس نشود.

## ساختار
`index.html`، `shop/`، `category/`، `p/` (محصولات)، `cart/`، `checkout/`، `login/`، `account/`، `orders/`، `order/`، `faq/`، `page/`، `admin/` و `assets/` (CSS، JS، آیکون‌ها، `data/catalog.json`) و `uploads/demo/` (عکس محصولات).
