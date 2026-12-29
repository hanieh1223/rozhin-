import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import { getAdminOverview, getAdminSession, logoutAdmin } from '../services/adminService.js';
import './admin.css';
import usePageMeta from '../hooks/usePageMeta.js';

const number = (value) => new Intl.NumberFormat('fa-IR').format(Number(value) || 0);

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
      setError(requestError.message);
      setLoggingOut(false);
    }
  }

  if (loading) return <main className="admin-loading" dir="rtl" role="status">در حال دریافت اطلاعات داشبورد...</main>;

  return (
    <main className="admin-main admin-dashboard" dir="rtl">
      <header className="admin-topbar">
        <div><p className="admin-eyebrow">مدیریت فروشگاه</p><h1>نمای کلی</h1></div>
        <div className="admin-topbar__user">
          <span>{admin?.name || 'مدیر فروشگاه'}</span>
          <Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'در حال خروج...' : 'خروج از حساب'}</Button>
        </div>
      </header>

      {error && <div className="admin-form__error" role="alert"><span>{error}</span><Button variant="secondary" onClick={() => setRetryKey((current) => current + 1)}>تلاش دوباره</Button></div>}

      <section className="admin-welcome">
        <p className="admin-eyebrow">ROZHIN JEWELRY</p>
        <h2>خلاصه وضعیت فروشگاه</h2>
        <p>آمار زیر از اطلاعات ثبت‌شده در سامانه خوانده می‌شود. پرداخت و ارسال در این نسخه به‌صورت آزمایشی شبیه‌سازی شده‌اند.</p>
        <div className="admin-welcome__actions">
          <Link to="/admin/products/new">افزودن محصول</Link>
          <Link to="/admin/products">مشاهده فهرست محصولات</Link>
        </div>
      </section>

      <section className="admin-overview-grid" aria-label="آمار فروشگاه">
        <article><span>محصولات فعال</span><strong>{overview ? number(overview.active_products) : '—'}</strong><small>قابل نمایش در فروشگاه</small></article>
        <article><span>مشتریان</span><strong>{overview ? number(overview.customers) : '—'}</strong><small>حساب‌های ثبت‌شده</small></article>
        <article><span>کل سفارش‌ها</span><strong>{overview ? number(overview.total_orders) : '—'}</strong><small>{overview ? number(overview.today_orders) + ' سفارش امروز' : 'آمار دریافت نشد'}</small></article>
        <article><span>در انتظار پرداخت</span><strong>{overview ? number(overview.awaiting_payment) : '—'}</strong><small>رزروهای منتظر پرداخت</small></article>
        <article><span>پرداخت‌های آزمایشی موفق</span><strong>{overview ? number(overview.paid_orders) : '—'}</strong><small>تراکنش‌های موفق ثبت‌شده</small></article>
        <article><span>مجموع پرداخت آزمایشی</span><strong>{overview ? number(Math.round(overview.paid_revenue_irr / 10)) + ' تومان' : '—'}</strong><small>مجموع مبالغ ثبت‌شده</small></article>
      </section>
      {!overview && !error && <p className="admin-dashboard__hint" role="status">آمار در دسترس نیست؛ صفحه را تازه‌سازی کنید.</p>}
    </main>
  );
}
