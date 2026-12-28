import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import { getAdminSession } from '../services/adminService.js';
import { getAdminOrders, updateAdminOrderStatus } from '../services/adminOrderService.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './admin-products.css';

const STATUS_LABELS = {
  pending: 'ثبت‌شده',
  awaiting_payment: 'در انتظار پرداخت',
  paid: 'پرداخت‌شده',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال‌شده',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
  refunded: 'مستردشده',
};

const ALLOWED_NEXT_STATUS = {
  pending: ['cancelled'],
  awaiting_payment: ['cancelled'],
  paid: ['processing'],
  processing: ['shipped'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  refunded: [],
};

export default function AdminOrdersPage() {
  usePageMeta('مدیریت سفارش‌ها | روژین', 'مشاهده و مدیریت سفارش‌های فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });

  const [rows, setRows] = useState([]);
  const [csrf, setCsrf] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  async function load() {
    const [session, orders] = await Promise.all([
      getAdminSession(),
      getAdminOrders(),
    ]);
    if (!session.authenticated) {
      throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    }
    setCsrf(session.csrf_token || '');
    setRows(orders);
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
    Promise.all([getAdminSession(), getAdminOrders()])
      .then(([session, orders]) => {
        if (!active) return;
        if (!session.authenticated) {
          throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        }
        setCsrf(session.csrf_token || '');
        setRows(orders);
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
    return rows.filter((order) => {
      if (filter !== 'all' && order.status !== filter) return false;
      if (!normalizedQuery) return true;
      const searchable = [
        order.order_number,
        order.receiver_name,
        order.receiver_phone,
        order.customer_name,
        order.customer_email,
        order.shipping_tracking_code,
        ...(order.items || []).map((item) => item.product_name),
      ].filter(Boolean).join(' ').toLocaleLowerCase('fa');
      return searchable.includes(normalizedQuery);
    });
  }, [rows, filter, query]);

  async function changeOrderStatus(order, nextStatus) {
    const nextLabel = STATUS_LABELS[nextStatus] || nextStatus;
    if (!window.confirm(`وضعیت سفارش ${order.order_number} به «${nextLabel}» تغییر کند؟`)) {
      return;
    }

    setBusy(Number(order.id));
    setError('');
    setNotice('');
    try {
      await updateAdminOrderStatus(Number(order.id), nextStatus, csrf);
      await load();
      setNotice('وضعیت سفارش به‌روزرسانی شد.');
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
          <h1>سفارش‌ها</h1>
          <p>مشاهده سفارش‌های ثبت‌شده و مدیریت وضعیت آن‌ها</p>
        </div>
        <div className="admin-products__actions">
          <Link to="/admin">بازگشت به داشبورد</Link>
        </div>
      </header>

      {error && (
        <div className="admin-form__error" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={retryLoad} disabled={loading}>
            تلاش دوباره
          </Button>
        </div>
      )}
      {notice && <p className="admin-products__notice" role="status">{notice}</p>}

      <section className="admin-products__panel">
        <div className="admin-products__list-heading">
          <h2>فهرست سفارش‌ها ({filtered.length})</h2>
          <Input
            aria-label="جست‌وجوی سفارش‌ها"
            placeholder="شماره سفارش، مشتری، تلفن یا محصول"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Select
            aria-label="فیلتر وضعیت سفارش"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">همه وضعیت‌ها</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>

        {loading ? (
          <p role="status">در حال دریافت سفارش‌ها...</p>
        ) : (
          <div className="admin-products__table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">شماره سفارش</th>
                  <th scope="col">اقلام سفارش</th>
                  <th scope="col">مشتری و نشانی ارسال</th>
                  <th scope="col">مبلغ کل (ریال)</th>
                  <th scope="col">آخرین پرداخت</th>
                  <th scope="col">تاریخ</th>
                  <th scope="col">رهگیری / مهلت</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">تغییر وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const nextStatuses = ALLOWED_NEXT_STATUS[order.status] || [];
                  return (
                    <tr key={order.id}>
                      <td><bdi>{order.order_number}</bdi></td>
                      <td>
                        {(order.items || []).map((item, index) => (
                          <small key={`${item.sku || item.product_name}-${index}`}>
                            {item.product_name} × {item.quantity}
                          </small>
                        ))}
                      </td>
                      <td>
                        {order.receiver_name}
                        <small><bdi>{order.receiver_phone}</bdi></small>
                        <small>{order.customer_email || '—'}</small>
                        <small>{order.shipping_address}</small>
                        <small>کد پستی: <bdi>{order.postal_code || '—'}</bdi></small>
                      </td>
                      <td>
                        <bdi>{new Intl.NumberFormat('fa-IR').format(Number(order.total_amount_irr) || 0)}</bdi>
                      </td>
                      <td>
                        {order.last_payment ? (
                          <>
                            <small>{({ successful: 'موفق', failed: 'ناموفق', pending: 'در انتظار', refunded: 'مسترد' })[order.last_payment.status] || order.last_payment.status}</small>
                            <small><bdi>{order.last_payment.transaction_id || 'بدون شناسه تراکنش'}</bdi></small>
                          </>
                        ) : 'ثبت نشده'}
                      </td>
                      <td><bdi>{new Date(order.created_at).toLocaleString('fa-IR')}</bdi></td>
                      <td>
                        {order.shipping_tracking_code ? (
                          <>
                            <small>کد رهگیری: <bdi>{order.shipping_tracking_code}</bdi></small>
                            <small>ارسال: <bdi>{order.shipped_at || '—'}</bdi></small>
                            {order.delivered_at && <small>تحویل: <bdi>{order.delivered_at}</bdi></small>}
                          </>
                        ) : order.status === 'awaiting_payment' && order.reservation_expires_at ? (
                          <small>پایان رزرو: <bdi>{order.reservation_expires_at}</bdi></small>
                        ) : 'هنوز ارسال نشده'}
                      </td>
                      <td>{STATUS_LABELS[order.status] || order.status}</td>
                      <td>
                        <Select
                          aria-label={`وضعیت سفارش ${order.order_number}`}
                          value={order.status}
                          disabled={!csrf || busy === Number(order.id) || nextStatuses.length === 0}
                          onChange={(event) => changeOrderStatus(order, event.target.value)}
                        >
                          <option value={order.status}>
                            {STATUS_LABELS[order.status] || order.status}
                          </option>
                          {nextStatuses.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status] || status}
                            </option>
                          ))}
                        </Select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && (
              <p className="admin-products__empty">
                {rows.length ? 'سفارشی با این عبارت یا وضعیت پیدا نشد.' : 'هنوز سفارشی ثبت نشده است.'}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
