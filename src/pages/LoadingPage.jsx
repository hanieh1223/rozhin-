import React from 'react';
import {Link} from 'react-router-dom';
import usePageMeta from '../hooks/usePageMeta.js';
import './loading.css';
export default function LoadingPage(){usePageMeta('در حال بارگذاری | روژین','صفحه بارگذاری وب‌سایت جواهرات روژین.', { robots: 'noindex,nofollow' });return <main id="main-content" className="loading-page" dir="rtl"><div className="loader-container" role="status" aria-label="در حال بارگذاری"><span className="loader load-1"/><span className="loader load-2"/><span className="loader load-3"/></div><p>جواهرات روژین</p><Link to="/">ورود به وب‌سایت</Link></main>}