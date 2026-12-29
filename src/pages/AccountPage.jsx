import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  getCustomerSession,
  loginCustomer,
  registerCustomer,
} from '../services/customerService.js';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { HomeHeader } from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './account.css';

const EMPTY_FORM = {
  full_name: '',
  phone: '',
  email: '',
  password: '',
};

export default function AccountPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnPath = typeof location.state?.from === 'string'
    ? location.state.from
    : location.state?.from?.pathname;
  const [mode, setMode] = useState('login');
  const [csrf, setCsrf] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  usePageMeta('حساب کاربری | روژین', 'ورود و ایجاد حساب کاربری فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });

  const loadSession = useCallback(async () => {
    setSessionReady(false);
    setError('');
    try {
      const session = await getCustomerSession();
      setCsrf(session.csrf_token || '');
      if (session.authenticated) {
        navigate(returnPath || '/account/orders', { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSessionReady(true);
    }
  }, [navigate, returnPath]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!csrf || busy) return;

    setBusy(true);
    setError('');
    try {
      if (mode === 'register') {
        await registerCustomer(form, csrf);
      } else {
        await loginCustomer({
          phone: form.phone,
          password: form.password,
        }, csrf);
      }
      navigate(returnPath || '/account/orders', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-page" dir="rtl">
      <HomeHeader/>
      <main id="main-content" className="account-card">
        <p className="eyebrow">حساب کاربری روژین</p>
        <h1>{mode === 'login' ? 'ورود به حساب' : 'ساخت حساب کاربری'}</h1>

        <div className="account-tabs" role="group" aria-label="انتخاب نوع ورود">
          <Button
            type="button"
            variant="secondary"
            aria-pressed={mode === 'login'}
            onClick={() => setMode('login')}
          >
            ورود
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-pressed={mode === 'register'}
            onClick={() => setMode('register')}
          >
            ثبت‌نام
          </Button>
        </div>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <>
              <label>
                نام و نام خانوادگی
                <Input
                  name="full_name"
                  value={form.full_name}
                  onChange={updateField}
                  autoComplete="name"
                  required
                  maxLength="180"
                />
              </label>
              <label>
                ایمیل (اختیاری)
                <Input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  autoComplete="email"
                  maxLength="190"
                />
              </label>
            </>
          )}

          <label>
            شماره همراه
            <Input
              name="phone"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={updateField}
              pattern="\+?[0-9۰-۹٠-٩]{10,15}"
              maxLength="16"
              required
            />
          </label>
          <label>
            رمز عبور
            <Input
              type="password"
              name="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={updateField}
              required
              minLength={mode === 'login' ? 1 : 10}
            />
          </label>

          {error && <p role="alert" className="account-error">{error}</p>}
          {!csrf && error && (
            <Button type="button" variant="secondary" onClick={loadSession}>
              بررسی دوباره اتصال
            </Button>
          )}
          <Button type="submit" disabled={busy || !sessionReady || !csrf}>
            {busy
              ? 'در حال انجام...'
              : !sessionReady
                ? 'در حال بررسی حساب...'
                : mode === 'login' ? 'ورود' : 'ثبت‌نام'}
          </Button>
        </form>

        <Link to="/shop">بازگشت به فروشگاه</Link>
      </main>
      <SiteFooter/>
    </div>
  );
}
