import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import { getAdminOverview, getAdminSession, logoutAdmin } from '../services/adminService.js';
import './admin.css';
import usePageMeta from '../hooks/usePageMeta.js';

export default function AdminDashboardPage() {
  usePageMeta('مدیریت فروشگاه | روژین', 'داشبورد مدیریت فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });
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

  if (loading) return <main className="admin-loading" dir="rtl">در حال بررسی دسترسی مدیر...</main>;
  if (!admin) {
    return (
      <main className="admin-loading" dir="rtl">
        {error && <p role="alert">{error}</p>}
        {!error && <p>برای مشاهده پنل ابتدا وارد شوید.</p>}
        {error && (
          <Button type="button" onClick={() => setRetryKey((current) => current + 1)}>
            تلاش دوباره
          </Button>
        )}
        <Link to="/admin/login">رفتن به صفحه ورود مدیر</Link>
      </main>
    );
  }

  return (
    <main className="admin-layout" dir="rtl">
      <aside className="admin-sidebar">
        <Link className="admin-sidebar__brand" to="/">ROZHIN <span>مدیریت</span></Link>
        <nav aria-label="منوی مدیریت">
          <span className="admin-sidebar__section">مدیریت فروشگاه</span>
          <Link className="is-current" to="/admin">نمای کلی</Link>
          <Link to="/admin/products">محصولات</Link>
          <Link to="/admin/categories">دسته‌بندی‌ها</Link>
          <Link to="/admin/orders">سفارش‌ها</Link>
          <Link to="/admin/customers">مشتریان</Link>
          <Link to="/admin/inventory">گردش موجودی</Link>
          <Link to="/admin/commerce-settings">قیمت‌گذاری و ارسال</Link>
        </nav>
        <Link className="admin-sidebar__store" to="/shop">مشاهده فروشگاه</Link>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <div><p className="admin-eyebrow">پنل مدیریت</p><h1>نمای کلی</h1></div>
          <div className="admin-topbar__user"><span>{admin?.name || 'مدیر فروشگاه'}</span><Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'در حال خروج...' : 'خروج'}</Button></div>
        </header>
        {error && (
          <div className="admin-form__error" role="alert">
            <p>{error}</p>
            <Button variant="secondary" onClick={() => setRetryKey((current) => current + 1)}>
              تلاش دوباره
            </Button>
          </div>
        )}
        <section className="admin-welcome">
          <p className="admin-eyebrow">ROZHIN JEWELRY</p>
          <h2>به پنل مدیریت روژین خوش آمدید</h2>
          <p>مدیریت محصولات، قیمت‌گذاری آموزشی، سفارش‌ها، مشتریان، ارسال آزمایشی و گردش موجودی از این پنل در دسترس است. پرداخت‌ها و نرخ‌های این نسخه شبیه‌سازی شده‌اند.</p>
        </section>
        <section className="admin-overview-grid" aria-label="آمار فروشگاه">
          <article><span>محصولات فعال</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(overview.active_products) : '—'}</strong><small>محصولات قابل نمایش در فروشگاه</small></article>
          <article><span>مشتریان</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(overview.customers) : '—'}</strong><small>حساب‌های ثبت‌شده</small></article>
          <article><span>کل سفارش‌ها</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(overview.total_orders) : '—'}</strong><small>{overview ? new Intl.NumberFormat('fa-IR').format(overview.today_orders) + ' سفارش امروز' : 'در حال دریافت آمار'}</small></article>
          <article><span>در انتظار پرداخت</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(overview.awaiting_payment) : '—'}</strong><small>رزروهای منتظر پرداخت</small></article>
          <article><span>سفارش‌های پرداخت آزمایشی</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(overview.paid_orders) : '—'}</strong><small>دارای تراکنش موفق ثبت‌شده</small></article>
          <article><span>مجموع پرداخت آزمایشی موفق</span><strong>{overview ? new Intl.NumberFormat('fa-IR').format(Math.round(overview.paid_revenue_irr / 10)) + ' تومان' : '—'}</strong><small>بر اساس تراکنش‌های شبیه‌سازی‌شده موفق</small></article>
        </section>
      </section>
    </main>
  );
}
