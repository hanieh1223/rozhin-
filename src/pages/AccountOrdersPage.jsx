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
      const session = await getCustomerSession();
      if (!session.authenticated) {
        navigate('/account', { replace: true });
        return;
      }
      const orderResponse = await getCustomerOrders();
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

        {location.state?.paidOrder && (
          <p className="account-notice" role="status">
            پرداخت آزمایشی سفارش <bdi>{location.state.paidOrder}</bdi> با موفقیت ثبت شد.
            این تراکنش واقعی نیست و وجهی جابه‌جا نشده است.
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
                {order.items?.length > 0 && (
                  <ul className="account-order__items">
                    {order.items.map((item, index) => (
                      <li key={`${order.id}-${index}`}>
                        {item.product_name} × {new Intl.NumberFormat('fa-IR').format(Number(item.quantity) || 0)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <strong>
                  <bdi>{formatRialAsToman(order.total_amount_irr)}</bdi> تومان
                </strong>
                <small>{ORDER_STATUS_LABELS[order.status] || order.status}</small>
                {order.shipping_method_name && (
                  <small>روش ارسال: {order.shipping_method_name}</small>
                )}
                {order.shipping_tracking_code && (
                  <small>کد رهگیری: <bdi>{order.shipping_tracking_code}</bdi></small>
                )}
                {order.shipped_at && (
                  <small>تاریخ ارسال: <bdi>{order.shipped_at}</bdi></small>
                )}
                {order.delivered_at && (
                  <small>تاریخ تحویل: <bdi>{order.delivered_at}</bdi></small>
                )}
                {order.status === 'awaiting_payment' && order.reservation_expires_at && (
                  <small>
                    پایان مهلت رزرو: <bdi>{order.reservation_expires_at}</bdi>
                  </small>
                )}
                {order.status === 'awaiting_payment' && (
                  <Link className="account-order__payment" to={`/payment/${order.id}`}>
                    ادامه پرداخت آزمایشی
                  </Link>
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
