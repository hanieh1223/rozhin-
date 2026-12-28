import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Checkbox from '../components/ui/Checkbox.jsx';
import { getAdminSession } from '../services/adminService.js';
import { archiveAdminProduct, getAdminProducts, saveAdminProduct, uploadAdminProductImage } from '../services/adminProductService.js';
import { getCategories } from '../services/categoryService.js';
import { getProductImageUrl } from '../services/productService.js';
import './admin-products.css';
import usePageMeta from '../hooks/usePageMeta.js';

const EMPTY_FORM = { name:'', sku:'', slug:'', category_id:'', description:'', price_irr:'', stock_quantity:'0', weight_gram:'', karat:'', gold_rate_irr_per_gram:'', labor_fee_irr:'', profit_percent:'', tax_percent:'', status:'draft', is_featured:false };

export default function AdminProductsPage() {
  usePageMeta('مدیریت محصولات | روژین', 'ثبت و مدیریت محصولات فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });
  const [admin, setAdmin] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [editingImagePath, setEditingImagePath] = useState('');
  const [selectedImagePreview, setSelectedImagePreview] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    const [session, productRows, categoryRows] = await Promise.all([getAdminSession(), getAdminProducts(), getCategories()]);
    if (!session.authenticated) throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    setAdmin(session.admin);
    setCsrfToken(session.csrf_token || '');
    setProducts(productRows);
    setCategories(categoryRows);
  }, []);

  async function retryLoad() {
    setLoading(true);
    try { await load(); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminSession(), getAdminProducts(), getCategories()])
      .then(([session, productRows, categoryRows]) => {
        if (!active) return;
        if (!session.authenticated) throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        setAdmin(session.admin);
        setCsrfToken(session.csrf_token || '');
        setProducts(productRows);
        setCategories(categoryRows);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => products.filter((item) => `${item.name} ${item.sku}`.toLocaleLowerCase('fa').includes(query.toLocaleLowerCase('fa'))), [products, query]);
  useEffect(() => {
    if (!imageFile) {
      setSelectedImagePreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(imageFile);
    setSelectedImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);
  const setField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    if (name === 'name' && !editingId) {
      const slug = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      setForm((current) => ({ ...current, name: value, slug }));
    }
  };
  const resetForm = () => { setForm(EMPTY_FORM); setEditingId(null); setImageFile(null); setEditingImagePath(''); setSelectedImagePreview(''); };

  function startEdit(product) {
    setEditingId(Number(product.id));
    setImageFile(null);
    setSelectedImagePreview('');
    setEditingImagePath(product.image_path || '');
    setForm({
      name:product.name || '', sku:product.sku || '', slug:product.slug || '',
      category_id:String(product.category_id || ''), description:product.description || '',
      price_irr:String(product.price_irr ?? ''), stock_quantity:String(product.stock_quantity ?? 0),
      weight_gram:String(product.weight_gram ?? ''), karat:String(product.karat ?? ''),
      gold_rate_irr_per_gram:String(product.gold_rate_irr_per_gram ?? ''),
      labor_fee_irr:String(product.labor_fee_irr ?? ''), profit_percent:String(product.profit_percent ?? ''),
      tax_percent:String(product.tax_percent ?? ''), status:product.status || 'draft',
      is_featured:Boolean(Number(product.is_featured)),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    const numericFields = ['category_id','price_irr','stock_quantity','weight_gram','karat','gold_rate_irr_per_gram','labor_fee_irr','profit_percent','tax_percent'];
    const payload = { ...form, action: editingId ? 'update' : 'create', ...(editingId ? { id: editingId } : {}) };
    numericFields.forEach((key) => { if (payload[key] === '') payload[key] = null; });
    try {
      const saved = await saveAdminProduct(payload, csrfToken);
      const targetId = editingId || saved.id;
      if (!targetId) throw new Error('محصول ذخیره شد اما شناسه آن از سرور دریافت نشد؛ فهرست را تازه‌سازی کنید.');
      // Persist the new ID before uploading its image. If upload fails, retrying
      // the form updates the same product instead of creating a duplicate.
      setEditingId(Number(targetId));
      if (imageFile) {
        try {
          await uploadAdminProductImage(targetId, imageFile, csrfToken);
        } catch (uploadError) {
          await load();
          setError(uploadError.message);
          setNotice('اطلاعات محصول ذخیره شد، اما تصویر بارگذاری نشد. می‌توانید تصویر را دوباره انتخاب و ذخیره کنید.');
          return;
        }
      }
      await load();
      setNotice(editingId ? 'تغییرات محصول ذخیره شد.' : 'محصول جدید ثبت شد.');
      resetForm();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function handleArchive(product) {
    if (!window.confirm(`محصول «${product.name}» از فروشگاه خارج شود؟`)) return;
    setError(''); setNotice('');
    try {
      await archiveAdminProduct(Number(product.id), csrfToken);
      await load();
      setNotice('محصول بایگانی شد و دیگر در فروشگاه نمایش داده نمی‌شود.');
      if (editingId === Number(product.id)) resetForm();
    } catch (requestError) { setError(requestError.message); }
  }

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div><p className="admin-eyebrow">مدیریت فروشگاه</p><h1>محصولات</h1><p>ثبت و نگهداری اطلاعات محصولات جواهرات روژین</p></div>
        <div className="admin-products__actions"><span>{admin?.name || 'مدیر'}</span><Link to="/admin">بازگشت به داشبورد</Link></div>
      </header>
      {error && <div className="admin-form__error" role="alert"><span>{error}</span><Button variant="secondary" onClick={retryLoad} disabled={loading}>تلاش دوباره</Button></div>}
      {notice && <p className="admin-products__notice" role="status">{notice}</p>}
      <section className="admin-products__panel">
        <h2>{editingId ? 'ویرایش محصول' : 'افزودن محصول جدید'}</h2><p>اگر وزن و عیار را وارد کنید، قیمت نهایی در سرور با نرخ و فرمول تنظیم‌شده محاسبه و در دیتابیس ذخیره می‌شود؛ در غیر این صورت قیمت دستی استفاده می‌شود.</p>
        <form className="admin-product-form" onSubmit={handleSubmit}>
          <label>نام محصول<Input name="name" value={form.name} onChange={setField} required maxLength="220"/></label>
          <label>کد محصول / SKU<Input name="sku" value={form.sku} onChange={setField} required maxLength="100"/></label>
          <label>نشانی انگلیسی (Slug)<Input name="slug" value={form.slug} onChange={setField} pattern="[a-z0-9]+(-[a-z0-9]+)*" required/></label>
          <label>دسته‌بندی<Select name="category_id" value={form.category_id} onChange={setField} required><option value="">انتخاب کنید</option>{categories.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</Select></label>
          <label>قیمت دستی (ریال؛ فقط اگر وزن یا عیار وارد نمی‌کنید)<Input name="price_irr" type="number" min="0" step="1" value={form.price_irr} onChange={setField}/></label>
          <label>موجودی<Input name="stock_quantity" type="number" min="0" step="1" value={form.stock_quantity} onChange={setField} required/></label>
          <label>وزن (گرم)<Input name="weight_gram" type="number" min="0" step="0.001" value={form.weight_gram} onChange={setField}/></label>
          <label>عیار<Input name="karat" type="number" min="0" step="0.01" value={form.karat} onChange={setField}/></label>
          <label>نرخ هر گرم (ریال)<Input name="gold_rate_irr_per_gram" type="number" min="0" value={form.gold_rate_irr_per_gram} onChange={setField}/></label>
          <label>اجرت (ریال)<Input name="labor_fee_irr" type="number" min="0" value={form.labor_fee_irr} onChange={setField}/></label>
          <label>سود (درصد)<Input name="profit_percent" type="number" min="0" step="0.001" value={form.profit_percent} onChange={setField}/></label>
          <label>مالیات (درصد)<Input name="tax_percent" type="number" min="0" step="0.001" value={form.tax_percent} onChange={setField}/></label>
          <label>وضعیت انتشار<Select name="status" value={form.status} onChange={setField}><option value="draft">پیش‌نویس</option><option value="active">فعال</option><option value="archived">بایگانی</option></Select></label>
          <label className="admin-product-form__wide">توضیحات<Textarea name="description" rows="3" value={form.description} onChange={setField}/></label>
          <label>تصویر محصول (JPG، PNG یا WebP؛ حداکثر ۵ مگابایت)<Input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event)=>setImageFile(event.target.files?.[0] || null)} /></label>
          {(selectedImagePreview || editingImagePath) && (
            <div className="admin-product-image-preview" aria-live="polite">
              <span>{selectedImagePreview ? 'پیش‌نمایش تصویر انتخاب‌شده' : 'تصویر فعلی محصول'}</span>
              <img
                src={selectedImagePreview || getProductImageUrl(editingImagePath)}
                alt={form.name ? `تصویر ${form.name}` : 'پیش‌نمایش تصویر محصول'}
              />
            </div>
          )}
          <label className="admin-product-form__check"><Checkbox name="is_featured" checked={form.is_featured} onChange={setField}/> نمایش در محصولات ویژه</label>
          <div className="admin-product-form__actions"><Button type="submit" disabled={saving || !csrfToken}>{saving ? 'در حال ذخیره...' : editingId ? 'ذخیره تغییرات' : 'ثبت محصول'}</Button>{editingId && <Button variant="secondary" onClick={resetForm}>انصراف از ویرایش</Button>}</div>
        </form>
      </section>
      <section className="admin-products__panel">
        <div className="admin-products__list-heading"><h2>فهرست محصولات</h2><Input aria-label="جست‌وجوی محصولات" placeholder="جست‌وجو بر اساس نام یا کد" value={query} onChange={(event)=>setQuery(event.target.value)}/></div>
        {loading ? <p>در حال دریافت اطلاعات...</p> : <div className="admin-products__table-wrap"><table><thead><tr><th>محصول</th><th>دسته</th><th>قیمت (ریال)</th><th>موجودی</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>{filtered.map((product)=><tr key={product.id}><td><strong>{product.name}</strong><small>{product.sku}</small></td><td>{product.category_name}</td><td><bdi>{new Intl.NumberFormat('fa-IR').format(Number(product.price_irr))}</bdi></td><td>{product.stock_quantity}</td><td>{product.status === 'active' ? 'فعال' : product.status === 'archived' ? 'بایگانی' : 'پیش‌نویس'}</td><td><div className="admin-products__row-actions"><Button variant="secondary" disabled={!csrfToken} onClick={()=>startEdit(product)}>ویرایش</Button>{product.status !== 'archived' && <Button variant="ghost" disabled={!csrfToken} onClick={()=>handleArchive(product)}> بایگانی</Button>}</div></td></tr>)}</tbody></table>{filtered.length===0&&<p className="admin-products__empty">محصولی ثبت نشده است.</p>}</div>}
      </section>
    </main>
  );
}
