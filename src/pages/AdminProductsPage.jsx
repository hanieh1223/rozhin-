import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import { getAdminSession } from '../services/adminService.js';
import { archiveAdminProduct, getAdminProducts } from '../services/adminProductService.js';
import './admin-products.css';
import usePageMeta from '../hooks/usePageMeta.js';

const money = (value) => new Intl.NumberFormat('fa-IR').format(Number(value) || 0);
const statusLabel = { active: 'فعال', draft: 'پیش‌نویس', archived: 'بایگانی' };

export default function AdminProductsPage() {
  usePageMeta('فهرست محصولات | روژین', 'جست‌وجو و مدیریت محصولات فروشگاه روژین.', { robots: 'noindex,nofollow' });
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [csrf, setCsrf] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');

  async function load() {
    const [session, products] = await Promise.all([getAdminSession(), getAdminProducts()]);
    if (!session.authenticated) throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    setCsrf(session.csrf_token || '');
    setRows(products);
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminSession(), getAdminProducts()])
      .then(([session, products]) => {
        if (!active) return;
        if (!session.authenticated) throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        setCsrf(session.csrf_token || '');
        setRows(products);
      })
      .catch((requestError) => { if (active) setError(requestError.message || 'دریافت محصولات ناموفق بود.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('fa');
    return rows.filter((item) => {
      const matchesText = !term || `${item.name || ''} ${item.sku || ''}`.toLocaleLowerCase('fa').includes(term);
      return matchesText && (status === 'all' || item.status === status);
    });
  }, [rows, query, status]);

  async function archive(product) {
    if (!window.confirm(`محصول «${product.name}» بایگانی شود؟`)) return;
    setBusyId(Number(product.id));
    setError('');
    setNotice('');
    try {
      await archiveAdminProduct(Number(product.id), csrf);
      await load();
      setNotice('محصول بایگانی شد و در فروشگاه نمایش داده نمی‌شود.');
    } catch (requestError) {
      setError(requestError.message || 'بایگانی محصول انجام نشد.');
    } finally {
      setBusyId(null);
    }
  }

  async function retry() {
    setLoading(true);
    setError('');
    try { await load(); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div><p className="admin-eyebrow">مدیریت فروشگاه</p><h1>محصولات</h1><p>فهرست، جست‌وجو و ویرایش محصولات فروشگاه</p></div>
        <Link className="admin-link-button" to="/admin/products/new">افزودن محصول جدید</Link>
      </header>

      {error && <div className="admin-form__error" role="alert"><span>{error}</span><Button variant="secondary" onClick={retry} disabled={loading}>تلاش دوباره</Button></div>}
      {notice && <p className="admin-products__notice" role="status" aria-live="polite">{notice}</p>}

      <section className="admin-products__panel" aria-labelledby="product-list-title">
        <div className="admin-products__list-heading">
          <div><h2 id="product-list-title">همه محصولات</h2><p>{loading ? 'در حال دریافت فهرست...' : `${money(rows.length)} محصول ثبت‌شده`}</p></div>
          <div className="admin-products__filters">
            <label htmlFor="product-search">جست‌وجو</label>
            <Input id="product-search" placeholder="نام یا کد محصول" value={query} onChange={(event) => setQuery(event.target.value)} />
            <label htmlFor="product-status">وضعیت</label>
            <Select id="product-status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">همه وضعیت‌ها</option><option value="active">فعال</option><option value="draft">پیش‌نویس</option><option value="archived">بایگانی</option>
            </Select>
          </div>
        </div>

        {loading ? <p className="admin-products__loading" role="status">در حال دریافت محصولات...</p> : (
          <div className="admin-products__table-wrap">
            <table>
              <thead><tr><th scope="col">محصول</th><th scope="col">دسته‌بندی</th><th scope="col">قیمت (ریال)</th><th scope="col">موجودی</th><th scope="col">وضعیت</th><th scope="col">عملیات</th></tr></thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td><strong>{product.name}</strong><small><bdi>{product.sku}</bdi></small></td>
                    <td>{product.category_name || '—'}</td>
                    <td><bdi>{money(product.price_irr)}</bdi></td>
                    <td><bdi>{money(product.stock_quantity)}</bdi></td>
                    <td><span className={`admin-status admin-status--${product.status}`}>{statusLabel[product.status] || product.status}</span></td>
                    <td><div className="admin-products__row-actions">
                      <Link className="admin-table-link" to={`/admin/products/${product.id}/edit`}>ویرایش</Link>
                      {product.status !== 'archived' && <Button variant="ghost" disabled={!csrf || busyId === Number(product.id)} onClick={() => archive(product)}>{busyId === Number(product.id) ? 'در حال انجام...' : 'بایگانی'}</Button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <div className="admin-products__empty"><strong>{rows.length ? 'محصولی با این فیلتر پیدا نشد.' : 'هنوز محصولی ثبت نشده است.'}</strong><p>{rows.length ? 'عبارت جست‌وجو یا وضعیت را تغییر دهید.' : 'برای شروع، اولین محصول فروشگاه را ثبت کنید.'}</p>{!rows.length && <Link className="admin-link-button" to="/admin/products/new">ثبت اولین محصول</Link>}</div>}
          </div>
        )}
      </section>
    </main>
  );
}
