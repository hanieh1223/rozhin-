# وب‌سایت جواهرات روژین — React

بازنویسی فرانت‌اند وب‌سایت روژین با React و Vite. کدهای HTML صفحه‌ها به JSX تبدیل شده‌اند و منطق تعاملی با React state، effect و event handlers پیاده‌سازی شده است؛ فایل‌های HTML قدیمی به‌عنوان صفحه اجرایی نگهداری نمی‌شوند.

## معماری
```text
src/
  components/
    home/HomeSections.jsx
    ui/Button.jsx
    ErrorBoundary.jsx
    SectionHeading.jsx
    SiteHeader.jsx
    SiteFooter.jsx
  data/storeData.js
  hooks/usePageMeta.js
  pages/HomePage.jsx
  pages/AboutPage.jsx
  pages/LoadingPage.jsx
  pages/NotFoundPage.jsx
  styles/tokens.css
  styles/components.css
  App.jsx
  main.jsx
  app.css
public/font/  public/form/  public/img/
```

## تبدیل و قابلیت‌ها
- اسلایدر React با state/effect، کنترل قبلی/بعدی، انتخاب اسلاید و توقف حرکت.
- داده‌های دسته‌ها، محصولات، خدمات و مقالات در یک منبع مرکزی نگهداری می‌شوند.
- کارت محصول، هدر، فوتر، دکمه و تیتر بخش‌ها reusable هستند.
- جست‌وجوی فرانت‌اند روی نام، دسته و کد محصولات نمونه کار می‌کند.
- سبد خرید و علاقه‌مندی‌ها با React state شبیه‌سازی می‌شوند.
- فرم کنترل‌شده و اعتبارسنجی مرورگر دارد؛ رمز عبور در پیش‌نمایش افشا نمی‌شود.
- مسیرهای قدیمی HTML به routeهای React هدایت می‌شوند.
- Error Boundary و صفحه ۴۰۴ برای مدیریت خطا و مسیر ناموجود اضافه شده‌اند.

## استانداردها
- Design tokens برای رنگ، تایپوگرافی، فاصله، سایه و شعاع گوشه‌ها.
- فونت Parastoo به‌صورت مرکزی با font-display: swap.
- تگ‌های معنایی، label فرم، alt تصاویر، focus قابل مشاهده و skip link.
- چیدمان واکنش‌گرا برای موبایل، تبلت و دسکتاپ و پشتیبانی از prefers-reduced-motion.
- بارگذاری تنبل تصاویر محتوایی و اولویت بالاتر برای تصویر اول اسلایدر.

## اجرا و بررسی
```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```
GitHub Actions دستور build را پس از push اجرا می‌کند.

## محدوده بک‌اند
این مخزن فرانت‌اند است. جست‌وجو، علاقه‌مندی و سبد خرید فعلی در state صفحه هستند و پس از refresh باقی نمی‌مانند. فرم ثبت‌نام اطلاعات را به سرور ارسال نمی‌کند. ثبت سفارش، پرداخت، ورود امن، ذخیره داده‌ها، موجودی، پنل ادمین و اعتبارسنجی سمت سرور به API و بک‌اند امن نیاز دارند و در این نسخه پیاده‌سازی نشده‌اند.
