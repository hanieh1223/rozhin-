import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import { getAdminOverview, getAdminSession, logoutAdmin } from '../services/adminService.js';
import './admin.css';
import usePageMeta from '../hooks/usePageMeta.js';

const number = (value) => new Intl.NumberFormat('fa-IR').format(Number(value) || 0);
const toman = (rial) => `${number(Math.round((Number(rial) || 0) / 10))} تومان`;

export default function AdminDashboardPage() {
  usePageMeta('مدیریت فروشگاه | روژین', 'داشبورد مدیریت فروشگاه روژین.', { robots: 'noindex,nofollow' });
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [overview, setOverview] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const session = await getAdminSession();
        if (!active) return;
        if (!session.authenticated) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAdmin(session.admin);
        setCsrfToken(session.csrf_token || '');
        const result = await getAdminOverview();
        if (active) setOverview(result.data);
      } catch (requestError) {
        if (active) setError(requestError.message || 'دریافت اطلاعات داشبورد ناموفق بود.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => { active = false; };
  }, [navigate, retryKey]);

  async function handleLogout() {
    setLoggingOut(true);
    setError('');
    try {
      await logoutAdmin(csrfToken);
      navigate('/admin/login', { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'خروج از حساب انجام نشد.');
      setLoggingOut(false);
    }
  }

  const today = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  if (loading) {
    return <main className="admin-loading" dir="rtl" role="status" aria-live="polite"><span className="admin-loading__mark" aria-hidden="true" />در حال دریافت اطلاعات داشبورد...</main>;
  }

  const metrics = overview ? [
    { label: 'محصولات فعال', value: number(overview.active_products), note: 'محصول قابل نمایش در فروشگاه', tone: 'sand', href: '/admin/products' },
    { label: 'کل سفارش‌ها', value: number(overview.total_orders), note: `${number(overview.today_orders)} سفارش امروز`, tone: 'blue', href: '/admin/orders' },
    { label: 'مشتریان', value: number(overview.customers), note: 'حساب مشتریان ثبت‌شده', tone: 'neutral', href: '/admin/customers' },
    { label: 'در انتظار پرداخت', value: number(overview.awaiting_payment), note: 'نیازمند پیگیری', tone: 'amber', href: '/admin/orders' },
  ] : [];

  return (
    <main className="admin-main admin-dashboard" id="admin-main" dir="rtl">
      <header className="admin-topbar">
        <div className="admin-topbar__heading">
          <p className="admin-eyebrow">مدیریت فروشگاه</p>
          <h1>نمای کلی</h1>
          <p className="admin-topbar__date">{today}</p>
        </div>
        <div className="admin-topbar__user">
          <span className="admin-topbar__user-name">{admin?.name || 'مدیر فروشگاه'}</span>
          <Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'در حال خروج...' : 'خروج از حساب'}</Button>
        </div>
      </header>

      {error && <div className="admin-form__error" role="alert"><span>{error}</span><Button variant="secondary" onClick={() => setRetryKey((current) => current + 1)}>تلاش دوباره</Button></div>}

      <section className="admin-dashboard__intro" aria-labelledby="dashboard-welcome-title">
        <div>
          <p className="admin-dashboard__overline">ROZHIN / CONTROL PANEL</p>
          <h2 id="dashboard-welcome-title">خلاصه وضعیت فروشگاه</h2>
          <p>از این بخش می‌توانید وضعیت محصولات، سفارش‌ها و مشتریان را بررسی و مدیریت کنید.</p>
        </div>
        <div className="admin-dashboard__intro-actions">
          <Link className="admin-action-primary" to="/admin/products/new">افزودن محصول</Link>
          <Link className="admin-action-secondary" to="/shop" target="_blank" rel="noreferrer">مشاهده فروشگاه</Link>
        </div>
      </section>

      <section className="admin-dashboard__section" aria-labelledby="dashboard-stats-title">
        <div className="admin-dashboard__section-heading">
          <div><h2 id="dashboard-stats-title">شاخص‌های فروشگاه</h2><p>آخرین اطلاعات دریافت‌شده از پایگاه داده</p></div>
          <span className="admin-dashboard__live-label"><i aria-hidden="true" />اطلاعات سامانه</span>
        </div>
        {overview ? (
          <>
            <div className="admin-dashboard__metrics">
              {metrics.map((item) => (
                <Link className={`admin-metric admin-metric--${item.tone}`} to={item.href} key={item.label}>
                  <span className="admin-metric__label">{item.label}</span>
                  <strong className="admin-metric__value">{item.value}</strong>
                  <span className="admin-metric__note">{item.note}</span>
                  <span className="admin-metric__arrow" aria-hidden="true">←</span>
                </Link>
              ))}
            </div>
            <div className="admin-dashboard__secondary-metrics">
              <article><span>پرداخت‌های آزمایشی موفق</span><strong>{number(overview.paid_orders)}</strong></article>
              <article><span>مجموع پرداخت آزمایشی</span><strong>{toman(overview.paid_revenue_irr)}</strong></article>
            </div>
          </>
        ) : (
          <div className="admin-dashboard__empty" role="status">
            <strong>آمار بارگذاری نشد</strong>
            <p>ارتباط با سرویس آمار برقرار نشد. دوباره تلاش کنید؛ اطلاعات قبلی نمایش داده نمی‌شود.</p>
            <Button variant="secondary" onClick={() => setRetryKey((current) => current + 1)}>بارگذاری دوباره آمار</Button>
          </div>
        )}
      </section>

      <section className="admin-dashboard__section" aria-labelledby="dashboard-shortcuts-title">
        <div className="admin-dashboard__section-heading">
          <div><h2 id="dashboard-shortcuts-title">دسترسی سریع</h2><p>بخش موردنظر را مستقیم باز کنید.</p></div>
        </div>
        <div className="admin-dashboard__shortcuts">
          <Link to="/admin/products"><span className="admin-shortcut__number">۰۱</span><span><strong>مدیریت محصولات</strong><small>مشاهده، جست‌وجو و ویرایش محصولات</small></span><b aria-hidden="true">←</b></Link>
          <Link to="/admin/orders"><span className="admin-shortcut__number">۰۲</span><span><strong>پیگیری سفارش‌ها</strong><small>بررسی سفارش‌ها و تغییر وضعیت</small></span><b aria-hidden="true">←</b></Link>
          <Link to="/admin/categories"><span className="admin-shortcut__number">۰۳</span><span><strong>دسته‌بندی‌ها</strong><small>سامان‌دهی گروه‌های محصولات</small></span><b aria-hidden="true">←</b></Link>
          <Link to="/admin/inventory"><span className="admin-shortcut__number">۰۴</span><span><strong>گردش موجودی</strong><small>مشاهده ورود، خروج و رزرو کالا</small></span><b aria-hidden="true">←</b></Link>
          <Link to="/admin/customers"><span className="admin-shortcut__number">۰۵</span><span><strong>مشتریان</strong><small>مشاهده و مدیریت حساب‌ها</small></span><b aria-hidden="true">←</b></Link>
          <Link to="/admin/commerce-settings"><span className="admin-shortcut__number">۰۶</span><span><strong>قیمت‌گذاری و ارسال</strong><small>تنظیم فرمول قیمت و روش‌های ارسال</small></span><b aria-hidden="true">←</b></Link>
        </div>
      </section>

      <aside className="admin-dashboard__notice" aria-label="درباره نسخه آزمایشی">
        <span className="admin-dashboard__notice-mark" aria-hidden="true">i</span>
        <p><strong>درباره نسخه فعلی</strong> پرداخت و ارسال سفارش‌ها در این نسخه به‌صورت آزمایشی شبیه‌سازی می‌شوند؛ مبالغ و تعدادها از داده‌های ثبت‌شده در سامانه خوانده می‌شوند.</p>
      </aside>
    </main>
  );
}
