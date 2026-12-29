import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { getAdminSession, loginAdmin } from '../services/adminService.js';
import './admin.css';
import usePageMeta from '../hooks/usePageMeta.js';

export default function AdminLoginPage() {
  usePageMeta('ورود مدیر | روژین', 'ورود امن به پنل مدیریت فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });
  const navigate = useNavigate();
  const location = useLocation();
  const [csrfToken, setCsrfToken] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((session) => {
        if (!active) return;
        if (session.authenticated) navigate(location.state?.from?.pathname || '/admin', { replace: true });
        else setCsrfToken(session.csrf_token || '');
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [navigate, location.state]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!csrfToken) {
      setError('توکن امنیتی دریافت نشده است. صفحه را تازه‌سازی کنید.');
      return;
    }
    setSubmitting(true);
    try {
      await loginAdmin(identifier.trim(), password, csrfToken);
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-auth" dir="rtl">
      <section className="admin-auth__card" aria-labelledby="admin-login-title">
        <Link className="admin-auth__brand" to="/">ROZHIN <span>JEWELRY</span></Link>
        <p className="admin-eyebrow">مدیریت فروشگاه</p>
        <h1 id="admin-login-title">ورود مدیر</h1>
        <p className="admin-auth__description">برای ورود به پنل مدیریت، اطلاعات حساب مدیر را وارد کنید.</p>
        <form className="admin-form" onSubmit={handleSubmit}>
          <label htmlFor="admin-identifier">شماره موبایل یا ایمیل</label>
          <Input id="admin-identifier" name="identifier" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} required disabled={loading || submitting} />
          <label htmlFor="admin-password">رمز عبور</label>
          <Input id="admin-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={loading || submitting} />
          {error && <p className="admin-form__error" role="alert">{error}</p>}
          <Button type="submit" disabled={loading || submitting || !csrfToken}>{loading ? 'در حال بررسی...' : submitting ? 'در حال ورود...' : 'ورود به پنل'}</Button>
        </form>
        <Link className="admin-auth__back" to="/">بازگشت به فروشگاه</Link>
      </section>
    </main>
  );
}
