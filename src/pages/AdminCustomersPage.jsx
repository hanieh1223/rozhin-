import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { getAdminSession } from '../services/adminService.js';
import { getAdminCustomers, setCustomerActive } from '../services/adminCustomerService.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './admin-products.css';

export default function AdminCustomersPage() {
  usePageMeta('مدیریت مشتریان | روژین', 'مدیریت حساب مشتریان فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });

  const [rows, setRows] = useState([]);
  const [csrf, setCsrf] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [query, setQuery] = useState('');

  async function load() {
    const [session, customers] = await Promise.all([
      getAdminSession(),
      getAdminCustomers(),
    ]);
    if (!session.authenticated) {
      throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    }
    setCsrf(session.csrf_token || '');
    setRows(customers);
  }

  async function retryLoad() {
    setLoading(true);
    setError('');
    try {
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminSession(), getAdminCustomers()])
      .then(([session, customers]) => {
        if (!active) return;
        if (!session.authenticated) {
          throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        }
        setCsrf(session.csrf_token || '');
        setRows(customers);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('fa');
    if (!normalizedQuery) return rows;
    return rows.filter((customer) =>
      [customer.full_name, customer.phone, customer.email]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('fa')
        .includes(normalizedQuery),
    );
  }, [rows, query]);

  async function toggleCustomerStatus(customer) {
    const nextActive = !Number(customer.is_active);
    const actionLabel = nextActive ? 'فعال' : 'غیرفعال';
    if (!window.confirm(`حساب «${customer.full_name}» ${actionLabel} شود؟`)) {
      return;
    }

    setBusy(Number(customer.id));
    setError('');
    setNotice('');
    try {
      await setCustomerActive(Number(customer.id), nextActive, csrf);
      await load();
      setNotice('وضعیت حساب مشتری به‌روزرسانی شد.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div>
          <p className="admin-eyebrow">مدیریت فروشگاه</p>
          <h1>مشتریان</h1>
          <p>مشاهده حساب‌ها و وضعیت فعالیت مشتریان</p>
        </div>
        <Link to="/admin">بازگشت به داشبورد</Link>
      </header>

      {error && (
        <div role="alert" className="admin-form__error">
          <span>{error}</span>
          <Button variant="secondary" onClick={retryLoad} disabled={loading}>
            تلاش دوباره
          </Button>
        </div>
      )}
      {notice && <p role="status" className="admin-products__notice">{notice}</p>}

      <section className="admin-products__panel">
        <div className="admin-products__list-heading">
          <h2>فهرست مشتریان ({filtered.length})</h2>
          <Input
            aria-label="جست‌وجوی مشتریان"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جست‌وجوی نام، تلفن یا ایمیل"
          />
        </div>

        {loading ? (
          <p role="status">در حال دریافت اطلاعات مشتریان...</p>
        ) : (
          <div className="admin-products__table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">نام</th>
                  <th scope="col">شماره همراه</th>
                  <th scope="col">ایمیل</th>
                  <th scope="col">تعداد سفارش</th>
                  <th scope="col">مجموع سفارش‌ها (ریال)</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.full_name}</td>
                    <td><bdi>{customer.phone}</bdi></td>
                    <td>{customer.email || '—'}</td>
                    <td><bdi>{customer.orders_count}</bdi></td>
                    <td>
                      <bdi>
                        {new Intl.NumberFormat('fa-IR').format(Number(customer.total_orders_irr) || 0)}
                      </bdi>
                    </td>
                    <td>{Number(customer.is_active) ? 'فعال' : 'غیرفعال'}</td>
                    <td>
                      <Button
                        variant="secondary"
                        disabled={!csrf || busy === Number(customer.id)}
                        onClick={() => toggleCustomerStatus(customer)}
                      >
                        {busy === Number(customer.id)
                          ? 'در حال ذخیره...'
                          : Number(customer.is_active) ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && (
              <p className="admin-products__empty">
                {rows.length ? 'مشتری‌ای با این عبارت پیدا نشد.' : 'هنوز مشتری‌ای ثبت نشده است.'}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
