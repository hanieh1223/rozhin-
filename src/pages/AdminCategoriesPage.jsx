import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Checkbox from '../components/ui/Checkbox.jsx';
import { getAdminSession } from '../services/adminService.js';
import {
  archiveAdminCategory,
  getAdminCategories,
  saveAdminCategory,
} from '../services/adminCategoryService.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './admin-products.css';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  parent_id: '',
  sort_order: '0',
  is_active: true,
};

export default function AdminCategoriesPage() {
  usePageMeta('مدیریت دسته‌بندی‌ها | روژین', 'مدیریت دسته‌بندی‌های فروشگاه روژین.', {
    robots: 'noindex,nofollow',
  });

  const [rows, setRows] = useState([]);
  const [csrf, setCsrf] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    const [session, categories] = await Promise.all([
      getAdminSession(),
      getAdminCategories(),
    ]);
    if (!session.authenticated) {
      throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
    }
    setCsrf(session.csrf_token || '');
    setRows(categories);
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
    Promise.all([getAdminSession(), getAdminCategories()])
      .then(([session, categories]) => {
        if (!active) return;
        if (!session.authenticated) {
          throw new Error('نشست مدیر معتبر نیست؛ دوباره وارد شوید.');
        }
        setCsrf(session.csrf_token || '');
        setRows(categories);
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

  const availableParents = useMemo(
    () => rows.filter((row) => Number(row.is_active) === 1 && Number(row.id) !== editingId),
    [rows, editingId],
  );

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (name === 'name' && !editingId) {
      const slug = value.trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setForm((current) => ({ ...current, name: value, slug }));
    }
  }

  function startEditing(category) {
    setEditingId(Number(category.id));
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      parent_id: category.parent_id ? String(category.parent_id) : '',
      sort_order: String(category.sort_order ?? 0),
      is_active: Boolean(Number(category.is_active)),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const payload = {
      ...form,
      action: editingId ? 'update' : 'create',
      ...(editingId ? { id: editingId } : {}),
      parent_id: form.parent_id || null,
      sort_order: Number(form.sort_order),
    };

    try {
      await saveAdminCategory(payload, csrf);
      await load();
      resetForm();
      setNotice('دسته‌بندی ذخیره شد.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function archiveCategory(category) {
    if (!window.confirm(`دسته «${category.name}» غیرفعال شود؟`)) return;

    setError('');
    setNotice('');
    try {
      await archiveAdminCategory(Number(category.id), csrf);
      await load();
      if (editingId === Number(category.id)) resetForm();
      setNotice('دسته‌بندی غیرفعال شد.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="admin-products" dir="rtl">
      <header className="admin-products__header">
        <div>
          <p className="admin-eyebrow">مدیریت فروشگاه</p>
          <h1>دسته‌بندی‌ها</h1>
          <p>ساختار دسته‌بندی محصولات روژین</p>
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
        <h2>{editingId ? 'ویرایش دسته‌بندی' : 'افزودن دسته‌بندی'}</h2>
        <form className="admin-product-form" onSubmit={submit}>
          <label>
            نام دسته
            <Input
              name="name"
              value={form.name}
              onChange={updateField}
              maxLength="160"
              required
            />
          </label>
          <label>
            Slug انگلیسی
            <Input
              name="slug"
              value={form.slug}
              onChange={updateField}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength="120"
              required
            />
          </label>
          <label>
            دسته والد
            <Select name="parent_id" value={form.parent_id} onChange={updateField}>
              <option value="">بدون والد</option>
              {availableParents.map((parent) => (
                <option key={parent.id} value={parent.id}>{parent.name}</option>
              ))}
            </Select>
          </label>
          <label>
            ترتیب نمایش
            <Input
              name="sort_order"
              type="number"
              min="0"
              step="1"
              value={form.sort_order}
              onChange={updateField}
            />
          </label>
          <label className="admin-product-form__wide">
            توضیحات
            <Textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={updateField}
            />
          </label>
          <label className="admin-product-form__check">
            <Checkbox name="is_active" checked={form.is_active} onChange={updateField}/>
            فعال باشد
          </label>
          <div className="admin-product-form__actions">
            <Button type="submit" disabled={saving || !csrf}>
              {saving ? 'در حال ذخیره...' : editingId ? 'ذخیره تغییرات' : 'ثبت دسته‌بندی'}
            </Button>
            {editingId && (
              <Button type="button" variant="secondary" onClick={resetForm}>
                انصراف
              </Button>
            )}
          </div>
        </form>
      </section>

      <section className="admin-products__panel">
        <h2>فهرست دسته‌بندی‌ها</h2>
        {loading ? (
          <p role="status">در حال دریافت دسته‌بندی‌ها...</p>
        ) : (
          <div className="admin-products__table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">نام</th>
                  <th scope="col">Slug</th>
                  <th scope="col">والد</th>
                  <th scope="col">وضعیت</th>
                  <th scope="col">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((category) => (
                  <tr key={category.id}>
                    <td>{category.name}</td>
                    <td><bdi>{category.slug}</bdi></td>
                    <td>
                      {rows.find((parent) => Number(parent.id) === Number(category.parent_id))?.name || '—'}
                    </td>
                    <td>{Number(category.is_active) ? 'فعال' : 'غیرفعال'}</td>
                    <td>
                      <div className="admin-products__row-actions">
                        <Button
                          variant="secondary"
                          disabled={!csrf}
                          onClick={() => startEditing(category)}
                        >
                          ویرایش
                        </Button>
                        {Number(category.is_active) === 1 && (
                          <Button
                            variant="ghost"
                            disabled={!csrf}
                            onClick={() => archiveCategory(category)}
                          >
                            غیرفعال‌سازی
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <p className="admin-products__empty">دسته‌ای ثبت نشده است.</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
