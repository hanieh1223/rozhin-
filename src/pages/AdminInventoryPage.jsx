import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { getAdminSession } from '../services/adminService.js';
import { getAdminInventoryMovements } from '../services/adminInventoryService.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './admin-products.css';

const MOVEMENT_LABELS = {
  in: 'ورود موجودی',
  out: 'خروج موجودی',
  adjustment: 'اصلاح موجودی',
  reservation: 'رزرو سفارش',
  release: 'آزادسازی رزرو',
};

export default function AdminInventoryPage() {
  usePageMeta('گردش موجودی | روژین', 'گزارش ورود، خروج، اصلاح و رزرو موجودی محصولات.', {
    robots: 'noindex,nofollow',
  });

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  async function load() {
    const [session, movements] = await Promise.all([
      getAdminSession(),
      getAdminInventoryMovements(),
    ]);
    if (!session.authenticated) {
      throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    }
    setRows(movements);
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
    Promise.all([getAdminSession(), getAdminInventoryMovements()])
      .then(([session, movements]) => {
        if (!active) return;
        if (!session.authenticated) {
          throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        }
        setRows(movements);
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
    const normalized = query.trim().toLocaleLowerCase('fa');
    if (!normalized) return rows;
    return rows.filter((row) =>
      [
        row.product_name,
        row.sku,
        row.description,
        row.reference_type,
        MOVEMENT_LABELS[row.movement_type],
      ].filter(Boolean).join(' ').toLocaleLowerCase('fa').includes(normalized),
    );
  }, [rows, query]);

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div>
          <p className="admin-eyebrow">مدیریت فروشگاه</p>
          <h1>گردش موجودی</h1>
          <p>آخرین ۲۰۰ رویداد ثبت‌شده برای ورود، اصلاح، رزرو و آزادسازی موجودی</p>
        </div>
        <Link to="/admin">بازگشت به داشبورد</Link>
      </header>

      {error && (
        <div className="admin-form__error" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={retryLoad} disabled={loading}>
            تلاش دوباره
          </Button>
        </div>
      )}

      <section className="admin-products__panel">
        <div className="admin-products__list-heading">
          <h2>رویدادها ({filtered.length})</h2>
          <Input
            aria-label="جست‌وجوی گردش موجودی"
            placeholder="نام محصول، کد یا نوع رویداد"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {loading ? (
          <p role="status">در حال دریافت گردش موجودی...</p>
        ) : (
          <div className="admin-products__table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">محصول</th>
                  <th scope="col">نوع رویداد</th>
                  <th scope="col">تغییر تعداد</th>
                  <th scope="col">توضیحات</th>
                  <th scope="col">مرجع</th>
                  <th scope="col">تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.product_name}</strong>
                      <small><bdi>{row.sku}</bdi></small>
                    </td>
                    <td>{MOVEMENT_LABELS[row.movement_type] || row.movement_type}</td>
                    <td>
                      <bdi>
                        {Number(row.quantity_change) > 0 ? '+' : ''}
                        {new Intl.NumberFormat('fa-IR').format(Number(row.quantity_change) || 0)}
                      </bdi>
                    </td>
                    <td>{row.description || '—'}</td>
                    <td>
                      {row.reference_type || '—'}
                      {row.reference_id ? <small><bdi>#{row.reference_id}</bdi></small> : null}
                    </td>
                    <td><bdi>{new Date(row.created_at).toLocaleString('fa-IR')}</bdi></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && (
              <p className="admin-products__empty">
                {rows.length ? 'رویدادی با این عبارت پیدا نشد.' : 'هنوز گردش موجودی ثبت نشده است.'}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
