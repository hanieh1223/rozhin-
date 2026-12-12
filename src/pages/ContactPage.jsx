import React, { useState } from 'react';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import '../styles/store.css';

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', subject: 'راهنمایی خرید', message: '' });
  const update = key => event => setForm(current => ({ ...current, [key]: event.target.value }));
  const submit = event => { event.preventDefault(); setSent(true); };
  return <div className="store-page" dir="rtl"><SiteHeader /><main className="store-container">
    <div className="page-intro"><span>در کنار شما هستیم</span><h1>تماس با روژین</h1><p>برای راهنمایی خرید، استعلام قیمت یا پیگیری سفارش پیام بگذارید.</p></div>
    <div className="contact-layout"><section className="contact-details"><h2>راه‌های ارتباطی</h2><p><strong>نشانی:</strong> بازار بزرگ، خیابان ناصر خسرو، پاساژ نگین ناصر خسرو، طبقه زیر همکف، پلاک ۱۲</p><p><strong>موضوعات پاسخ‌گویی:</strong> راهنمایی انتخاب، اطلاع از قیمت و موجودی، سفارش و پیگیری</p><p className="muted-note">اطلاعات تماس تلفنی در محتوای فعلی مخزن ثبت نشده است.</p></section>
    <form className="contact-form" onSubmit={submit}><h2>ارسال پیام</h2>{sent ? <div className="success-message" role="status">پیام شما در این نسخه نمایشی ثبت نشده است. برای ارسال واقعی فرم، اتصال به API یا سرویس ایمیل لازم است.</div> : <><label>نام و نام خانوادگی<input required value={form.name} onChange={update('name')} /></label><label>شماره تماس<input required inputMode="tel" pattern="[0-9۰-۹+ -]{8,15}" value={form.phone} onChange={update('phone')} /></label><label>موضوع<select value={form.subject} onChange={update('subject')}><option>راهنمایی خرید</option><option>استعلام قیمت</option><option>پیگیری سفارش</option><option>سایر موارد</option></select></label><label>پیام<textarea required rows="5" value={form.message} onChange={update('message')} /></label><button className="primary-button" type="submit">ثبت پیام</button></>}</form></div>
  </main><SiteFooter /></div>;
}
