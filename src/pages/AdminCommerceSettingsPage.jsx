import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import { getAdminSession } from '../services/adminService.js';
import {
  archiveAdminShippingMethod,
  getAdminShippingMethods,
  getCommerceSettings,
  saveAdminShippingMethod,
  saveCommerceSettings,
} from '../services/adminCommerceService.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './admin-products.css';

const EMPTY_SETTINGS = {
  gold_rate_18k_irr_per_gram: '',
  default_profit_percent: '7',
  default_tax_percent: '10',
  price_rounding_irr: '1000',
};
const EMPTY_SHIPPING = {
  code: '',
  name: '',
  description: '',
  fee_irr: '0',
  free_shipping_threshold_irr: '',
  min_delivery_days: '2',
  max_delivery_days: '5',
  sort_order: '0',
  is_active: true,
};

function formatRial(value) {
  return new Intl.NumberFormat('fa-IR').format(Number(value) || 0);
}

export default function AdminCommerceSettingsPage() {
  usePageMeta('تنظیمات فروش و قیمت‌گذاری | روژین', 'مدیریت نرخ آزمایشی طلا، فرمول قیمت و روش‌های ارسال.', {
    robots: 'noindex,nofollow',
  });

  const navigate = useNavigate();
  const [csrf, setCsrf] = useState('');
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [shippingRows, setShippingRows] = useState([]);
  const [shippingForm, setShippingForm] = useState(EMPTY_SHIPPING);
  const [editingShippingId, setEditingShippingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingShipping, setSavingShipping] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const session = await getAdminSession();
    if (!session.authenticated) {
      navigate('/admin/login', { replace: true });
      throw new Error('برای مدیریت قیمت و ارسال ابتدا وارد پنل مدیر شوید.');
    }
    const [pricing, shipping] = await Promise.all([
      getCommerceSettings(),
      getAdminShippingMethods(),
    ]);
    setCsrf(session.csrf_token || '');
    setSettings(Object.fromEntries(
      Object.entries(pricing.data || {}).map(([key, value]) => [key, String(value)]),
    ));
    setShippingRows(shipping.data || []);
  }, [navigate]);

  useEffect(() => {
    let active = true;
    load()
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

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

  const preview = useMemo(() => {
    const weight = 1.25;
    const karat = 18;
    const rate = Number(settings.gold_rate_18k_irr_per_gram) || 0;
    const labor = 1000000;
    const profitPercent = Number(settings.default_profit_percent) || 0;
    const taxPercent = Number(settings.default_tax_percent) || 0;
    const rounding = Math.max(1, Number(settings.price_rounding_irr) || 1);
    const metal = weight * rate * (karat / 18);
    const profit = (metal + labor) * profitPercent / 100;
    const tax = (labor + profit) * taxPercent / 100;
    return Math.round((metal + labor + profit + tax) / rounding) * rounding;
  }, [settings]);

  async function savePricing(event) {
    event.preventDefault();
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      await saveCommerceSettings({
        gold_rate_18k_irr_per_gram: Number(settings.gold_rate_18k_irr_per_gram),
        default_profit_percent: Number(settings.default_profit_percent),
        default_tax_percent: Number(settings.default_tax_percent),
        price_rounding_irr: Number(settings.price_rounding_irr),
      }, csrf);
      setNotice('تنظیمات قیمت‌گذاری در پایگاه داده ذخیره شد.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingSettings(false);
    }
  }

  function editShipping(method) {
    setEditingShippingId(Number(method.id));
    setShippingForm({
      code: method.code || '',
      name: method.name || '',
      description: method.description || '',
      fee_irr: String(method.fee_irr ?? 0),
      free_shipping_threshold_irr: method.free_shipping_threshold_irr === null
        ? '' : String(method.free_shipping_threshold_irr),
      min_delivery_days: String(method.min_delivery_days ?? 2),
      max_delivery_days: String(method.max_delivery_days ?? 5),
      sort_order: String(method.sort_order ?? 0),
      is_active: Boolean(Number(method.is_active)),
    });
  }

  function resetShipping() {
    setEditingShippingId(null);
    setShippingForm(EMPTY_SHIPPING);
  }

  async function submitShipping(event) {
    event.preventDefault();
    setSavingShipping(true);
    setError('');
    setNotice('');
    try {
      await saveAdminShippingMethod({
        ...shippingForm,
        ...(editingShippingId ? { id: editingShippingId } : {}),
        fee_irr: Number(shippingForm.fee_irr),
        free_shipping_threshold_irr: shippingForm.free_shipping_threshold_irr === ''
          ? null : Number(shippingForm.free_shipping_threshold_irr),
        min_delivery_days: Number(shippingForm.min_delivery_days),
        max_delivery_days: Number(shippingForm.max_delivery_days),
        sort_order: Number(shippingForm.sort_order),
      }, csrf);
      await load();
      resetShipping();
      setNotice('روش ارسال ذخیره شد.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingShipping(false);
    }
  }

  async function archiveShipping(method) {
    if (!window.confirm(`روش «${method.name}» غیرفعال شود؟ سفارش‌های قبلی با نام و هزینه ثبت‌شده خود باقی می‌مانند.`)) return;
    setError('');
    try {
      await archiveAdminShippingMethod(Number(method.id), csrf);
      await load();
      if (editingShippingId === Number(method.id)) resetShipping();
      setNotice('روش ارسال غیرفعال شد.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div>
          <p className="admin-eyebrow">مدیریت فروشگاه</p>
          <h1>قیمت‌گذاری و ارسال</h1>
          <p>تمام ارقام این صفحه داده‌های آزمایشی پروژه دانشگاهی هستند.</p>
        </div>
        <Link to="/admin">بازگشت به داشبورد</Link>
      </header>

      {error && (
        <div className="admin-form__error" role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={retryLoad} disabled={loading}>
            تلاش دوباره
          </Button>
        </div>
      )}
      {notice && <p className="admin-products__notice" role="status">{notice}</p>}

      {loading ? <p role="status">در حال دریافت تنظیمات...</p> : (
        <>
          <section className="admin-products__panel">
            <h2>نرخ طلا و فرمول قیمت‌گذاری</h2>
            <p>
              فرمول آموزشی: ارزش طلا + اجرت + سود؛ مالیات نمایشی روی اجرت و سود محاسبه می‌شود.
              نرخ و درصدها هنگام ثبت سفارش در سرور استفاده و جزئیات آن در اقلام سفارش ذخیره می‌شود.
            </p>
            <form className="admin-product-form" onSubmit={savePricing}>
              <label className="admin-product-form__wide">
                نرخ آزمایشی هر گرم طلای ۱۸ عیار (ریال)
                <Input type="number" min="1000" step="1000" value={settings.gold_rate_18k_irr_per_gram || ''} onChange={(event) => setSettings((current) => ({ ...current, gold_rate_18k_irr_per_gram: event.target.value }))} required/>
              </label>
              <label>
                سود پیش‌فرض (درصد)
                <Input type="number" min="0" max="100" step="0.1" value={settings.default_profit_percent || ''} onChange={(event) => setSettings((current) => ({ ...current, default_profit_percent: event.target.value }))} required/>
              </label>
              <label>
                مالیات نمایشی (درصد)
                <Input type="number" min="0" max="100" step="0.1" value={settings.default_tax_percent || ''} onChange={(event) => setSettings((current) => ({ ...current, default_tax_percent: event.target.value }))} required/>
              </label>
              <label>
                دقت گرد کردن (ریال)
                <Input type="number" min="1" step="1" value={settings.price_rounding_irr || ''} onChange={(event) => setSettings((current) => ({ ...current, price_rounding_irr: event.target.value }))} required/>
              </label>
              <div className="admin-product-form__wide">
                <strong>نمونه محاسبه برای محصول ۱٫۲۵ گرمی، عیار ۱۸ و اجرت ۱٬۰۰۰٬۰۰۰ ریال:</strong>
                <p><bdi>{formatRial(preview)}</bdi> ریال — <bdi>{formatRial(Math.round(preview / 10))}</bdi> تومان</p>
              </div>
              <div className="admin-product-form__actions">
                <Button type="submit" disabled={savingSettings || !csrf}>{savingSettings ? 'در حال ذخیره...' : 'ذخیره تنظیمات قیمت'}</Button>
              </div>
            </form>
          </section>

          <section className="admin-products__panel">
            <h2>{editingShippingId ? 'ویرایش روش ارسال' : 'افزودن روش ارسال'}</h2>
            <p>روش‌ها و هزینه‌ها در دیتابیس نگهداری می‌شوند؛ هیچ شرکت حمل‌ونقل واقعی متصل نیست.</p>
            <form className="admin-product-form" onSubmit={submitShipping}>
              <label>کد یکتا (انگلیسی)<Input value={shippingForm.code} onChange={(event) => setShippingForm((current) => ({ ...current, code: event.target.value }))} pattern="[a-z0-9-]{2,60}" required/></label>
              <label>نام روش ارسال<Input value={shippingForm.name} onChange={(event) => setShippingForm((current) => ({ ...current, name: event.target.value }))} maxLength="160" required/></label>
              <label className="admin-product-form__wide">توضیحات<Textarea rows="2" value={shippingForm.description} onChange={(event) => setShippingForm((current) => ({ ...current, description: event.target.value }))}/></label>
              <label>هزینه (ریال)<Input type="number" min="0" value={shippingForm.fee_irr} onChange={(event) => setShippingForm((current) => ({ ...current, fee_irr: event.target.value }))} required/></label>
              <label>ارسال رایگان از مبلغ (ریال)<Input type="number" min="0" value={shippingForm.free_shipping_threshold_irr} onChange={(event) => setShippingForm((current) => ({ ...current, free_shipping_threshold_irr: event.target.value }))}/></label>
              <label>حداقل زمان (روز)<Input type="number" min="0" max="60" value={shippingForm.min_delivery_days} onChange={(event) => setShippingForm((current) => ({ ...current, min_delivery_days: event.target.value }))} required/></label>
              <label>حداکثر زمان (روز)<Input type="number" min="0" max="60" value={shippingForm.max_delivery_days} onChange={(event) => setShippingForm((current) => ({ ...current, max_delivery_days: event.target.value }))} required/></label>
              <label>ترتیب نمایش<Input type="number" value={shippingForm.sort_order} onChange={(event) => setShippingForm((current) => ({ ...current, sort_order: event.target.value }))}/></label>
              <label className="admin-product-form__check">
                <input type="checkbox" checked={shippingForm.is_active} onChange={(event) => setShippingForm((current) => ({ ...current, is_active: event.target.checked }))}/>
                فعال برای انتخاب مشتری
              </label>
              <div className="admin-product-form__actions">
                <Button type="submit" disabled={savingShipping || !csrf}>{savingShipping ? 'در حال ذخیره...' : editingShippingId ? 'ذخیره روش ارسال' : 'افزودن روش ارسال'}</Button>
                {editingShippingId && <Button type="button" variant="secondary" onClick={resetShipping}>انصراف</Button>}
              </div>
            </form>
          </section>

          <section className="admin-products__panel">
            <h2>روش‌های ارسال ثبت‌شده ({shippingRows.length})</h2>
            <div className="admin-products__table-wrap">
              <table>
                <thead><tr><th>روش</th><th>هزینه (ریال)</th><th>بازه تحویل</th><th>وضعیت</th><th>عملیات</th></tr></thead>
                <tbody>
                  {shippingRows.map((method) => (
                    <tr key={method.id}>
                      <td><strong>{method.name}</strong><small>{method.code}</small></td>
                      <td><bdi>{formatRial(method.fee_irr)}</bdi></td>
                      <td>{method.min_delivery_days} تا {method.max_delivery_days} روز</td>
                      <td>{Number(method.is_active) ? 'فعال' : 'غیرفعال'}</td>
                      <td>
                        <div className="admin-products__row-actions">
                          <Button type="button" variant="secondary" onClick={() => editShipping(method)}>ویرایش</Button>
                          {Number(method.is_active) === 1 && <Button type="button" variant="ghost" onClick={() => archiveShipping(method)}>غیرفعال‌سازی</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!shippingRows.length && <p className="admin-products__empty">روش ارسالی ثبت نشده است.</p>}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
