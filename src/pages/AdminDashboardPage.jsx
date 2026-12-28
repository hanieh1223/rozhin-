import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import { getAdminSession, logoutAdmin } from '../services/adminService.js';
import './admin.css';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((session) => {
        if (!active) return;
        if (!session.authenticated) navigate('/admin/login', { replace: true });
        else {
          setAdmin(session.admin);
          setCsrfToken(session.csrf_token || '');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [navigate]);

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
        <p role="alert">{error || 'برای مشاهده پنل ابتدا وارد شوید.'}</p>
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
          <span className="admin-sidebar__disabled" aria-disabled="true">محصولات <small>در مرحله بعد</small></span>
          <span className="admin-sidebar__disabled" aria-disabled="true">دسته‌بندی‌ها</span>
          <span className="admin-sidebar__disabled" aria-disabled="true">سفارش‌ها</span>
          <span className="admin-sidebar__disabled" aria-disabled="true">کاربران</span>
        </nav>
        <Link className="admin-sidebar__store" to="/shop">مشاهده فروشگاه</Link>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <div><p className="admin-eyebrow">پنل مدیریت</p><h1>نمای کلی</h1></div>
          <div className="admin-topbar__user"><span>{admin?.name || 'مدیر فروشگاه'}</span><Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>{loggingOut ? 'در حال خروج...' : 'خروج'}</Button></div>
        </header>
        {error && <p className="admin-form__error" role="alert">{error}</p>}
        <section className="admin-welcome">
          <p className="admin-eyebrow">ROZHIN JEWELRY</p>
          <h2>به پنل مدیریت روژین خوش آمدید</h2>
          <p>ورود مدیر با موفقیت انجام شده است. بخش‌های مدیریتی به‌ترتیب و با اتصال امن به پایگاه داده فعال می‌شوند.</p>
        </section>
        <section className="admin-overview-grid" aria-label="وضعیت بخش‌ها">
          <article><span>اتصال پایگاه داده</span><strong>متصل</strong><small>بررسی‌شده از طریق API</small></article>
          <article><span>مدیریت محصولات</span><strong>در حال آماده‌سازی</strong><small>مرحله بعدی توسعه</small></article>
          <article><span>سفارش‌ها و پرداخت‌ها</span><strong>فعال نشده</strong><small>پس از تکمیل محصولات</small></article>
        </section>
      </section>
    </main>
  );
}
