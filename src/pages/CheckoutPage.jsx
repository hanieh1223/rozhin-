import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { createCustomerOrder, getCustomerSession } from '../services/customerService.js';
import { formatPrice, parsePrice } from '../utils/price.js';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import { HomeHeader } from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './checkout.css';

const EMPTY_ADDRESS = {
  receiver_name: '',
  receiver_phone: '',
  province: '',
  city: '',
  postal_code: '',
  shipping_address: '',
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, count, clearCart } = useCart();
  const [csrf, setCsrf] = useState('');
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  usePageMeta('تکمیل سفارش | روژین', 'ثبت اطلاعات ارسال سفارش فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });

  const loadCustomerSession = useCallback(async () => {
    setSessionReady(false);
    setError('');
    try {
      const session = await getCustomerSession();
      if (!session.authenticated) {
        navigate('/account', { state: { from: '/checkout' } });
        return;
      }
      setCsrf(session.csrf_token || '');
      setForm((current) => ({
        ...current,
        receiver_name: session.customer?.name || '',
        receiver_phone: session.customer?.phone || '',
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSessionReady(true);
    }
  }, [navigate]);

  useEffect(() => {
    loadCustomerSession();
  }, [loadCustomerSession]);

  const estimatedTotal = items.reduce(
    (sum, item) => sum + parsePrice(item.product.price) * item.quantity,
    0,
  );

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (!items.length || !csrf || busy) return;

    setBusy(true);
    setError('');
    try {
      const result = await createCustomerOrder({
        ...form,
        items: items.map((item) => ({
          product_id: Number(item.product.databaseId || item.product.id),
          quantity: item.quantity,
        })),
      }, csrf);

      clearCart();
      navigate('/account/orders', {
        state: { createdOrder: result.order },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="store-page" dir="rtl">
      <HomeHeader cartCount={count}/>
      <main id="main-content" className="checkout-page page-container">
        <nav className="breadcrumbs" aria-label="مسیر صفحه">
          <Link to="/">صفحه اصلی</Link>
          <span aria-hidden="true">/</span>
          <Link to="/cart">سبد خرید</Link>
          <span aria-hidden="true">/</span>
          <span>تکمیل سفارش</span>
        </nav>

        <header>
          <p className="eyebrow">مرحله پایانی ثبت سفارش</p>
          <h1>اطلاعات ارسال</h1>
        </header>

        {!items.length ? (
          <section className="cart-empty">
            <h2>سبد خرید شما خالی است</h2>
            <p>برای ثبت سفارش ابتدا محصولی به سبد خرید اضافه کنید.</p>
            <Link className="ui-button ui-button--primary" to="/shop">
              مشاهده فروشگاه
            </Link>
          </section>
        ) : (
          <div className="checkout-layout">
            <form onSubmit={submitOrder}>
              <label>
                نام گیرنده
                <Input
                  name="receiver_name"
                  value={form.receiver_name}
                  onChange={updateField}
                  autoComplete="name"
                  required
                  maxLength="180"
                />
              </label>
              <label>
                شماره همراه
                <Input
                  name="receiver_phone"
                  value={form.receiver_phone}
                  onChange={updateField}
                  autoComplete="tel"
                  inputMode="tel"
                  pattern="\\+?[0-9۰-۹٠-٩]{10,15}"
                  maxLength="16"
                  required
                />
              </label>
              <label>
                استان
                <Input
                  name="province"
                  value={form.province}
                  onChange={updateField}
                  autoComplete="address-level1"
                  required
                  maxLength="120"
                />
              </label>
              <label>
                شهر
                <Input
                  name="city"
                  value={form.city}
                  onChange={updateField}
                  autoComplete="address-level2"
                  required
                  maxLength="120"
                />
              </label>
              <label>
                کد پستی ۱۰ رقمی
                <Input
                  name="postal_code"
                  value={form.postal_code}
                  onChange={updateField}
                  autoComplete="postal-code"
                  inputMode="numeric"
                  pattern="[0-9۰-۹٠-٩]{10}"
                  maxLength="10"
                  required
                />
              </label>
              <label className="checkout-wide">
                نشانی کامل
                <Textarea
                  name="shipping_address"
                  rows="4"
                  value={form.shipping_address}
                  onChange={updateField}
                  autoComplete="street-address"
                  required
                  minLength="10"
                  maxLength="3000"
                />
              </label>

              {error && <p className="checkout-error" role="alert">{error}</p>}
              {!csrf && error && (
                <Button type="button" variant="secondary" onClick={loadCustomerSession}>
                  بررسی دوباره اتصال حساب
                </Button>
              )}
              <Button type="submit" disabled={busy || !sessionReady || !csrf}>
                {busy
                  ? 'در حال ثبت سفارش...'
                  : !sessionReady
                    ? 'در حال بررسی حساب...'
                    : 'ثبت سفارش و ادامه'}
              </Button>
            </form>

            <aside>
              <h2>خلاصه سفارش</h2>
              {items.map((item) => (
                <div key={item.product.id}>
                  <span>{item.product.name} × {item.quantity}</span>
                  <strong>
                    {formatPrice(parsePrice(item.product.price) * item.quantity)} تومان
                  </strong>
                </div>
              ))}
              <hr/>
              <div>
                <strong>جمع تقریبی</strong>
                <strong>{formatPrice(estimatedTotal)} تومان</strong>
              </div>
              <p>
                این مبلغ بر اساس اطلاعات فعلی سبد در مرورگر است. مبلغ نهایی هنگام ثبت سفارش
                از دیتابیس سرور محاسبه می‌شود. درگاه پرداخت هنوز متصل نیست؛ این مرحله فقط
                سفارش را ثبت می‌کند و پرداختی انجام نمی‌شود.
              </p>
            </aside>
          </div>
        )}
      </main>
      <SiteFooter/>
    </div>
  );
}
