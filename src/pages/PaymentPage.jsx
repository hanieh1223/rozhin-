import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import {
  getCustomerPayment,
  getCustomerSession,
  simulateCustomerPayment,
} from '../services/customerService.js';
import Button from '../components/ui/Button.jsx';
import { HomeHeader } from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './account.css';

function formatToman(rial) {
  return new Intl.NumberFormat('fa-IR').format(Math.round((Number(rial) || 0) / 10));
}

function createRequestKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 18)}`;
}

const PAYMENT_LABELS = {
  successful: 'پرداخت آزمایشی موفق',
  failed: 'پرداخت ناموفق',
};

function getPaymentLabel(payment) {
  if (payment?.gateway_response?.scenario === 'cancel') return 'پرداخت لغو شده';
  return PAYMENT_LABELS[payment?.status] || payment?.status || 'نامشخص';
}

export default function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [csrf, setCsrf] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  usePageMeta('پرداخت آزمایشی | روژین', 'شبیه‌سازی فرایند پرداخت سفارش در پروژه دانشگاهی.', {
    robots: 'noindex,nofollow',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const session = await getCustomerSession();
      if (!session.authenticated) {
        navigate('/account', { replace: true, state: { from: `/payment/${orderId}` } });
        return;
      }
      setCsrf(session.csrf_token || '');
      const result = await getCustomerPayment(orderId);
      setOrder(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [navigate, orderId]);

  useEffect(() => {
    load();
  }, [load]);

  async function runScenario(scenario) {
    if (!csrf || busy || !order) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await simulateCustomerPayment({
        order_id: Number(orderId),
        scenario,
        idempotency_key: createRequestKey(),
      }, csrf);
      if (result.order_status === 'paid') {
        clearCart();
        navigate('/account/orders', {
          replace: true,
          state: { paidOrder: order.order_number },
        });
        return;
      }
      setNotice(
        scenario === 'cancel'
          ? 'پرداخت توسط کاربر لغو شد؛ سفارش تا پایان مهلت رزرو قابل تلاش مجدد است.'
          : 'پرداخت ناموفق بود؛ هیچ مبلغی دریافت نشده است. می‌توانید دوباره تلاش کنید.',
      );
      await load();
    } catch (requestError) {
      setError(requestError.message);
      await load();
    } finally {
      setBusy(false);
    }
  }

  const isPaid = order?.status === 'paid' ||
    ['processing', 'shipped', 'completed'].includes(order?.status);

  return (
    <div className="account-page" dir="rtl">
      <HomeHeader/>
      <main id="main-content" className="account-card">
        <p className="eyebrow">درگاه پرداخت پروژه</p>
        <h1>پرداخت آزمایشی سفارش</h1>
        <p role="note" className="account-notice">
          محیط شبیه‌سازی دانشگاهی است؛ اطلاعات کارت بانکی وارد نکنید. هیچ وجه واقعی جابه‌جا نمی‌شود.
        </p>

        {loading ? (
          <p role="status">در حال دریافت اطلاعات سفارش...</p>
        ) : error && !order ? (
          <div role="alert" className="account-error">
            <p>{error}</p>
            <Button variant="secondary" onClick={load}>تلاش دوباره</Button>
          </div>
        ) : order ? (
          <>
            <section className="payment-summary">
              <p>شماره سفارش: <bdi>{order.order_number}</bdi></p>
              <p>روش ارسال: {order.shipping_method_name || 'ثبت‌نشده'}</p>
              <p>مبلغ کالاها: <bdi>{formatToman(order.subtotal_irr)}</bdi> تومان</p>
              <p>هزینه ارسال: <bdi>{formatToman(order.shipping_cost_irr)}</bdi> تومان</p>
              <strong>مبلغ قابل پرداخت: <bdi>{formatToman(order.total_amount_irr)}</bdi> تومان</strong>
              <p>وضعیت سفارش: {isPaid ? 'پرداخت‌شده' : order.status === 'awaiting_payment' ? 'در انتظار پرداخت' : order.status}</p>
              {order.reservation_expires_at && (
                <p>پایان مهلت رزرو: <bdi>{order.reservation_expires_at}</bdi></p>
              )}
            </section>

            {order.last_payment && (
              <p className="account-notice" role="status">
                آخرین تلاش: {getPaymentLabel(order.last_payment)}
                {order.last_payment.transaction_id
                  ? <> — شناسه آزمایشی: <bdi>{order.last_payment.transaction_id}</bdi></>
                  : null}
              </p>
            )}
            {notice && <p className="account-notice" role="status">{notice}</p>}
            {error && <p className="account-error" role="alert">{error}</p>}

            {isPaid ? (
              <p>این سفارش پرداخت آزمایشی موفق دارد. <Link to="/account/orders">مشاهده سفارش‌ها</Link></p>
            ) : order.status === 'awaiting_payment' ? (
              <div className="payment-actions">
                <Button disabled={busy || !csrf} onClick={() => runScenario('success')}>
                  {busy ? 'در حال پردازش...' : 'شبیه‌سازی پرداخت موفق'}
                </Button>
                <Button variant="secondary" disabled={busy || !csrf} onClick={() => runScenario('failure')}>
                  شبیه‌سازی پرداخت ناموفق
                </Button>
                <Button variant="ghost" disabled={busy || !csrf} onClick={() => runScenario('cancel')}>
                  انصراف از پرداخت
                </Button>
              </div>
            ) : (
              <p>این سفارش در وضعیت قابل پرداخت نیست. <Link to="/account/orders">مشاهده سفارش‌ها</Link></p>
            )}
          </>
        ) : null}
        <Link to="/shop">بازگشت به فروشگاه</Link>
      </main>
      <SiteFooter/>
    </div>
  );
}
