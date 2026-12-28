import React from 'react';
import {Link} from 'react-router-dom';
import usePageMeta from '../hooks/usePageMeta.js';
export default function NotFoundPage(){usePageMeta('صفحه پیدا نشد | روژین','صفحه درخواستی در وب‌سایت روژین پیدا نشد.', { robots: 'noindex,nofollow' });return <main className="not-found-page" dir="rtl"><p className="not-found-page__code">۴۰۴</p><h1>صفحه موردنظر پیدا نشد</h1><p>ممکن است نشانی صفحه تغییر کرده یا صفحه حذف شده باشد.</p><Link to="/">بازگشت به صفحه اصلی</Link></main>}