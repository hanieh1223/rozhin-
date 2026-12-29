import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Checkbox from '../components/ui/Checkbox.jsx';
import { getAdminSession } from '../services/adminService.js';
import { getAdminProducts, saveAdminProduct, uploadAdminProductImage } from '../services/adminProductService.js';
import { getCategories } from '../services/categoryService.js';
import { getProductImageUrl } from '../services/productService.js';
import './admin-products.css';
import './admin-product-form.css';
import usePageMeta from '../hooks/usePageMeta.js';

const EMPTY_FORM = {
  name: '', sku: '', slug: '', category_id: '', description: '', price_irr: '',
  stock_quantity: '0', weight_gram: '', karat: '', gold_rate_irr_per_gram: '',
  labor_fee_irr: '', profit_percent: '', tax_percent: '', status: 'draft', is_featured: false,
};

const NUMERIC_FIELDS = ['category_id', 'price_irr', 'stock_quantity', 'weight_gram', 'karat', 'gold_rate_irr_per_gram', 'labor_fee_irr', 'profit_percent', 'tax_percent'];

export default function AdminProductFormPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(productId);
  usePageMeta(editing ? 'ویرایش محصول | روژین' : 'افزودن محصول | روژین', 'فرم ثبت و ویرایش محصولات فروشگاه روژین.', { robots: 'noindex,nofollow' });

  const [csrf, setCsrf] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [currentImage, setCurrentImage] = useState('');
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [session, categoryRows, products] = await Promise.all([
          getAdminSession(),
          getCategories(),
          editing ? getAdminProducts() : Promise.resolve([]),
        ]);
        if (!session.authenticated) throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        if (editing) {
          const product = products.find((item) => Number(item.id) === Number(productId));
          if (!product) throw new Error('محصول موردنظر پیدا نشد.');
          if (active) {
            setForm({
              name: product.name || '', sku: product.sku || '', slug: product.slug || '',
              category_id: String(product.category_id || ''), description: product.description || '',
              price_irr: String(product.price_irr ?? ''), stock_quantity: String(product.stock_quantity ?? 0),
              weight_gram: String(product.weight_gram ?? ''), karat: String(product.karat ?? ''),
              gold_rate_irr_per_gram: String(product.gold_rate_irr_per_gram ?? ''),
              labor_fee_irr: String(product.labor_fee_irr ?? ''), profit_percent: String(product.profit_percent ?? ''),
              tax_percent: String(product.tax_percent ?? ''), status: product.status || 'draft',
              is_featured: Boolean(Number(product.is_featured)),
            });
            setCurrentImage(product.image_path || '');
          }
        }
        if (active) {
          setCsrf(session.csrf_token || '');
          setCategories(categoryRows);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'دریافت اطلاعات فرم ناموفق بود.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [editing, productId]);

  useEffect(() => {
    if (!imageFile) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const activeCategoryCount = useMemo(() => categories.length, [categories]);
  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    if (form.status === 'active' && Number(form.price_irr) < 1 && !(Number(form.weight_gram) > 0 && Number(form.karat) > 0)) {
      setError('برای فعال‌کردن محصول، قیمت دستی را وارد کنید یا وزن و عیار را برای محاسبه قیمت تکمیل کنید.');
      setSaving(false);
      return;
    }

    const skuSlug = form.sku.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const slug = form.slug.trim() || skuSlug || `product-${Date.now()}`;
    const payload = { ...form, slug, action: editing ? 'update' : 'create', ...(editing ? { id: Number(productId) } : {}) };
    NUMERIC_FIELDS.forEach((key) => { if (payload[key] === '') payload[key] = null; });

    try {
      const saved = await saveAdminProduct(payload, csrf);
      const savedId = Number(productId || saved.id);
      if (!savedId) throw new Error('پاسخ سرور شناسه محصول را برنگرداند. فهرست محصولات را بررسی کنید.');
      if (imageFile) {
        try {
          await uploadAdminProductImage(savedId, imageFile, csrf);
        } catch (uploadError) {
          setError(uploadError.message || 'اطلاعات محصول ذخیره شد اما تصویر بارگذاری نشد.');
          setNotice('اطلاعات محصول ذخیره شد؛ برای جلوگیری از ثبت تکراری، همین صفحه را نگه دارید و تصویر را دوباره انتخاب کنید.');
          if (!editing) navigate(`/admin/products/${savedId}/edit`, { replace: true });
          return;
        }
      }
      navigate('/admin/products', { replace: true, state: { notice: editing ? 'تغییرات محصول ذخیره شد.' : 'محصول جدید با موفقیت ثبت شد.' } });
    } catch (requestError) {
      setError(requestError.message || 'ذخیره محصول انجام نشد.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="admin-loading" dir="rtl" role="status">در حال آماده‌سازی فرم محصول...</main>;

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div><p className="admin-eyebrow">مدیریت فروشگاه / محصولات</p><h1>{editing ? 'ویرایش محصول' : 'افزودن محصول جدید'}</h1><p>اطلاعات محصول را تکمیل کنید؛ فیلدهای ستاره‌دار الزامی هستند.</p></div>
        <Link className="admin-link-button admin-link-button--quiet" to="/admin/products">بازگشت به فهرست محصولات</Link>
      </header>

      {error && <div className="admin-form__error" role="alert">{error}</div>}
      {notice && <p className="admin-products__notice" role="status" aria-live="polite">{notice}</p>}

      {!categories.length && <div className="admin-form__warning" role="status">هنوز دسته‌بندی فعالی ثبت نشده است. ابتدا از بخش دسته‌بندی‌ها یک دسته فعال بسازید.</div>}

      <form className="admin-product-form-page" onSubmit={submit}>
        <section className="admin-products__panel" aria-labelledby="basic-info-title">
          <div className="admin-form-section__heading"><span>۱</span><div><h2 id="basic-info-title">اطلاعات اصلی</h2><p>نام، کد و دسته‌بندی محصول</p></div></div>
          <div className="admin-product-form">
            <label htmlFor="product-name">نام محصول <span aria-hidden="true">*</span><Input id="product-name" name="name" value={form.name} onChange={updateField} required maxLength="220" autoComplete="off"/></label>
            <label htmlFor="product-sku">کد محصول (SKU) <span aria-hidden="true">*</span><Input id="product-sku" name="sku" value={form.sku} onChange={updateField} required maxLength="100" autoComplete="off"/></label>
            <label htmlFor="product-category">دسته‌بندی <span aria-hidden="true">*</span><Select id="product-category" name="category_id" value={form.category_id} onChange={updateField} required><option value="">انتخاب دسته‌بندی</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></label>
            <label htmlFor="product-slug">نشانی انگلیسی محصول <Input id="product-slug" name="slug" value={form.slug} onChange={updateField} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength="180" placeholder="اختیاری؛ از کد محصول ساخته می‌شود" aria-describedby="product-slug-help"/></label>
            <p className="admin-field-help" id="product-slug-help">فقط حروف کوچک انگلیسی، عدد و خط تیره مجاز است. اگر خالی بماند، از کد محصول ساخته می‌شود.</p>
            <label className="admin-product-form__wide" htmlFor="product-description">توضیحات محصول<Textarea id="product-description" name="description" rows="4" value={form.description} onChange={updateField} maxLength="20000"/></label>
          </div>
        </section>

        <section className="admin-products__panel" aria-labelledby="price-info-title">
          <div className="admin-form-section__heading"><span>۲</span><div><h2 id="price-info-title">قیمت و موجودی</h2><p>قیمت دستی یا اطلاعات محاسبه قیمت طلا</p></div></div>
          <div className="admin-product-form">
            <label htmlFor="product-status">وضعیت انتشار<Select id="product-status" name="status" value={form.status} onChange={updateField}><option value="draft">پیش‌نویس</option><option value="active">فعال در فروشگاه</option><option value="archived">بایگانی</option></Select></label>
            <label htmlFor="product-stock">موجودی (عدد) <span aria-hidden="true">*</span><Input id="product-stock" name="stock_quantity" type="number" min="0" step="1" value={form.stock_quantity} onChange={updateField} required/></label>
            <label htmlFor="product-price">قیمت دستی (ریال)<Input id="product-price" name="price_irr" type="number" min="0" step="1" value={form.price_irr} onChange={updateField} aria-describedby="product-price-help"/></label>
            <p className="admin-field-help" id="product-price-help">اگر قیمت دستی وارد نکنید، می‌توانید با تکمیل وزن، عیار و نرخ طلا از محاسبه خودکار استفاده کنید.</p>
            <label htmlFor="product-weight">وزن (گرم)<Input id="product-weight" name="weight_gram" type="number" min="0" step="0.001" value={form.weight_gram} onChange={updateField}/></label>
            <label htmlFor="product-karat">عیار<Input id="product-karat" name="karat" type="number" min="0" step="0.01" value={form.karat} onChange={updateField}/></label>
            <label htmlFor="product-rate">نرخ هر گرم (ریال)<Input id="product-rate" name="gold_rate_irr_per_gram" type="number" min="0" step="1" value={form.gold_rate_irr_per_gram} onChange={updateField}/></label>
            <label htmlFor="product-labor">اجرت (ریال)<Input id="product-labor" name="labor_fee_irr" type="number" min="0" step="1" value={form.labor_fee_irr} onChange={updateField}/></label>
            <label htmlFor="product-profit">سود (درصد)<Input id="product-profit" name="profit_percent" type="number" min="0" step="0.001" value={form.profit_percent} onChange={updateField}/></label>
            <label htmlFor="product-tax">مالیات (درصد)<Input id="product-tax" name="tax_percent" type="number" min="0" step="0.001" value={form.tax_percent} onChange={updateField}/></label>
            <label className="admin-product-form__check" htmlFor="product-featured"><Checkbox id="product-featured" name="is_featured" checked={form.is_featured} onChange={updateField}/> نمایش در محصولات ویژه</label>
          </div>
        </section>

        <section className="admin-products__panel" aria-labelledby="image-info-title">
          <div className="admin-form-section__heading"><span>۳</span><div><h2 id="image-info-title">تصویر محصول</h2><p>تصویر اصلی محصول را انتخاب کنید</p></div></div>
          <div className="admin-product-image-field">
            <label htmlFor="product-image">انتخاب تصویر (JPG، PNG یا WebP؛ حداکثر ۵ مگابایت)<Input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImageFile(event.target.files?.[0] || null)}/></label>
            {(preview || currentImage) && <div className="admin-product-image-preview"><span>{preview ? 'پیش‌نمایش تصویر انتخاب‌شده' : 'تصویر فعلی محصول'}</span><img src={preview || getProductImageUrl(currentImage)} alt={form.name ? `تصویر ${form.name}` : 'تصویر محصول'}/></div>}
          </div>
        </section>

        <div className="admin-product-form-page__actions">
          <Button type="submit" disabled={saving || !csrf || !activeCategoryCount}>{saving ? 'در حال ذخیره محصول...' : editing ? 'ذخیره تغییرات' : 'ثبت محصول'}</Button>
          <Button type="button" variant="secondary" disabled={saving} onClick={() => navigate('/admin/products')}>انصراف</Button>
        </div>
      </form>
    </main>
  );
}
