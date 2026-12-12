import React from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import '../styles/store.css';
export default function NotFoundPage() {
  return <div className="store-page" dir="rtl"><SiteHeader /><main className="empty-state not-found"><span>۴۰۴</span><h1>این صفحه پیدا نشد</h1><p>ممکن است نشانی تغییر کرده باشد.</p><Link className="primary-button" to="/">بازگشت به صفحه اصلی</Link></main><SiteFooter /></div>;
}
