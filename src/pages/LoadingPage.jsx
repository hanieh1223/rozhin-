import React from 'react';
import {Link} from 'react-router-dom';
import './loading.css';
export default function LoadingPage(){return <main className="loading-page" dir="rtl"><div className="loader-container" aria-label="صفحه بارگذاری روژین"><span className="loader load-1"/><span className="loader load-2"/><span className="loader load-3"/></div><p>جواهرات روژین</p><Link to="/">ورود به وب‌سایت</Link></main>}