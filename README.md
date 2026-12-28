# فروشگاه جواهرات روژین

بازنویسی و توسعه فروشگاه روژین با React و Vite؛ بک‌اند کاتالوگ با PHP و MySQL نیز به‌صورت مرحله‌ای در پوشه `backend` آماده شده است.

## ساختار اصلی

```text
src/
  components/
    ui/                 # Button, IconButton, Input, Select, FormField
    product/            # ProductCard, ProductSection
    home/
    SiteHeader.jsx
    SiteFooter.jsx
  context/CartContext.jsx
  data/storeData.js     # داده‌های نمونه فعلی
  pages/
    HomePage.jsx
    ShopPage.jsx
    ProductDetailPage.jsx
    CartPage.jsx
    AboutPage.jsx
    LoadingPage.jsx
    NotFoundPage.jsx
  services/
  styles/
  utils/price.js
  App.jsx

backend/
  database/schema.sql
  public/api/           # health.php, products.php
  src/bootstrap.php
```

## مسیرهای React

- `/` صفحه اصلی
- `/shop` فهرست محصولات با جست‌وجو، فیلتر دسته‌بندی و مرتب‌سازی
- `/product/:productId` جزئیات محصول
- `/cart` سبد خرید
- `/about` درباره روژین

## وضعیت فعلی فروشگاه

- کارت محصول، جزئیات محصول و فهرست فروشگاه از کامپوننت‌های مشترک استفاده می‌کنند.
- افزودن محصول، افزایش/کاهش تعداد و حذف از سبد خرید در تمام مسیرها از یک Cart Context مشترک استفاده می‌کند.
- قیمت جمع سبد با تبدیل ارقام فارسی و عربی محاسبه می‌شود.
- سبد خرید فعلاً در حافظه برنامه است و با refresh صفحه پاک می‌شود.
- داده‌های فرانت‌اند هنوز از `src/data/storeData.js` نمونه می‌آیند؛ API PHP هنوز به React متصل نشده است.
- اطلاعات وزن، عیار، اجرت، موجودی واقعی و فرمول نهایی قیمت‌گذاری تا ورود داده‌های تأییدشده کسب‌وکار تکمیل نمی‌شوند.
- پرداخت آنلاین، ثبت سفارش واقعی، حساب مشتری و پنل مدیریت هنوز فعال نیستند.

## بک‌اند PHP

اسکلت API کاتالوگ و schema اولیه در پوشه `backend` قرار دارد. راهنمای راه‌اندازی WAMP و متغیرهای محیطی در [backend/README.md](backend/README.md) است.

APIهای موجود:
- `GET /api/health.php`
- `GET /api/products.php?q=&category=&sort=`

برای اتصال فرانت‌اند به API، فایل `.env.example` را به `.env.local` کپی کنید و `VITE_API_BASE_URL` را روی آدرس پوشه `backend/public` در WAMP قرار دهید؛ نمونه: `http://localhost/rozhin/backend/public`. سپس سرور Vite را دوباره اجرا کنید. اگر این متغیر خالی باشد، سایت از کاتالوگ نمونه محلی استفاده می‌کند. اتصال واقعی پس از ساخت دیتابیس و ورود محصولات قابل آزمایش است.

واحد قیمت در دیتابیس ریال (`price_irr`) و واحد نمایش فروشگاه تومان است؛ فرانت‌اند تبدیل ۱۰ ریال به ۱ تومان را انجام می‌دهد.

## اجرای فرانت‌اند

```bash
npm install
npm run dev
npm run build
npm run preview
```

## استانداردها و CI

- اصول توسعه: [docs/DEVELOPMENT_STANDARDS.md](docs/DEVELOPMENT_STANDARDS.md)
- راهنمای کامپوننت‌ها: [docs/UI_COMPONENTS.md](docs/UI_COMPONENTS.md)
- GitHub Actions، syntax فایل‌های PHP و build فرانت‌اند را بررسی می‌کند.

## امنیت

- React مستقیماً به MySQL وصل نمی‌شود.
- رمزهای دیتابیس و تنظیمات محیطی نباید commit شوند.
- API از PDO prepared statements استفاده می‌کند.
- قبل از فعال‌سازی سفارش و پرداخت، قواعد قیمت‌گذاری، مالیات، اجرت، موجودی، احراز هویت و مجوزهای پنل مدیریت باید نهایی و سمت سرور اعتبارسنجی شوند.
