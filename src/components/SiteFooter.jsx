import React from 'react';
import { Link } from 'react-router-dom';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand"><img src="/img/logo3.png" alt="جواهرات روژین" /><p>زیبایی ماندگار، با ظرافتی برای هر روز.</p></div>
        <div><h3>دسترسی سریع</h3><Link to="/shop">فروشگاه</Link><Link to="/about">درباره ما</Link><Link to="/contact">تماس با ما</Link></div>
        <div><h3>ارتباط با روژین</h3><p>بازار بزرگ، خیابان ناصر خسرو، پاساژ نگین ناصر خسرو، طبقه زیر همکف، پلاک ۱۲</p><p>برای ثبت سفارش یا دریافت راهنمایی با ما در ارتباط باشید.</p></div>
      </div>
      <div className="footer-bottom"><span>© تمامی حقوق برای جواهرات روژین محفوظ است.</span><span>طراحی و تولید طلا و جواهر</span></div>
    </footer>
  );
}
