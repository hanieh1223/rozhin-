import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  getCustomerOrders,
  getCustomerSession,
  logoutCustomer,
} from '../services/customerService.js';
import Button from '../components/ui/Button.jsx';
import { HomeHeader } from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './account.css';

const ORDER_STATUS_LABELS = {
  pending: 'ثبت‌شده',
  awaiting_payment: 'در انتظار پرداخت',
  paid: 'پرداخت‌شده',
  processing: 'در حال آماده‌سازی',
  shipped: 'ارسال‌شده',
  completed: 'تکمیل‌شده',
  cancelled: 'لغوشده',
  refunded: 'مستردشده',
};

function formatRialAsToman(amount) {
  return new Intl.NumberFormat('fa-IR').format(Math.round((Number(amount) || 0) / 10));
}

export default function AccountOrdersPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [csrf, setCsrf] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  usePageMeta('سفارش‌های من | روژین', 'مشاهده وضعیت و سوابق سفارش‌های حساب کاربری.', {
    robots: 'noindex,nofollow',
  });

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [session, orderResponse] = await Promise.all([
        getCustomerSession(),
        getCustomerOrders(),
      ]);
      if (!session.authenticated) {
        navigate('/account', { replace: true });
        return;
      }
      setCustomer(session.customer);
      setCsrf(session.csrf_token || '');
      setOrders(Array.isArray(orderResponse.data) ? orderResponse.data : []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  async function logout() {
    if (!csrf || loggingOut) return;
    setLoggingOut(true);
    setError('');
    try {
      await logoutCustomer(csrf);
      navigate('/account', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      setLoggingOut(false);
    }
  }

  return (
    <div className="account-page" dir="rtl">
      <HomeHeader/>
      <main id="main-content" className="account-orders">
        <header>
          <div>
            <p className="eyebrow">حساب کاربری</p>
            <h1>سلام، {customer?.name || 'کاربر روژین'}</h1>
          </div>
          <Button
            variant="secondary"
            onClick={logout}
            disabled={!csrf || loggingOut}
          >
            {loggingOut ? 'در حال خروج...' : 'خروج'}
          </Button>
        </header>

        {error && (
          <div role="alert" className="account-error">
            <p>{error}</p>
            <Button type="button" variant="secondary" onClick={loadAccountData} disabled={loading}>
              تلاش دوباره
            </Button>
          </div>
        )}

        {location.state?.createdOrder && (
          <p className="account-notice" role="status">
            سفارش <bdi>{location.state.createdOrder.order_number}</bdi> ثبت شد.
            مبلغ ثبت‌شده در سرور:
            {' '}
            <bdi>{formatRialAsToman(location.state.createdOrder.total_amount_irr)}</bdi>
            {' '}تومان. این سفارش هنوز پرداخت نشده است.
          </p>
        )}

        <h2>سفارش‌های من</h2>
        {loading ? (
          <p role="status">در حال دریافت سفارش‌ها...</p>
        ) : orders.length ? (
          orders.map((order) => (
            <article key={order.id}>
              <div>
                <strong><bdi>{order.order_number}</bdi></strong>
                <small>{new Date(order.created_at).toLocaleString('fa-IR')}</small>
              </div>
              <div>
                <strong>
                  <bdi>{formatRialAsToman(order.total_amount_irr)}</bdi> تومان
                </strong>
                <small>{ORDER_STATUS_LABELS[order.status] || order.status}</small>
                {order.status === 'awaiting_payment' && order.reservation_expires_at && (
                  <small>
                    پایان مهلت رزرو: <bdi>{order.reservation_expires_at}</bdi>
                  </small>
                )}
              </div>
            </article>
          ))
        ) : (
          <p>هنوز سفارشی ثبت نکرده‌اید. <Link to="/shop">مشاهده فروشگاه</Link></p>
        )}
      </main>
      <SiteFooter/>
    </div>
  );
}
