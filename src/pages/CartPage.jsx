import React from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { formatPrice } from '../data/products.js';
import { useCart } from '../context/CartContext.jsx';
import '../styles/store.css';

export default function CartPage() {
  const { items, remove, setQuantity, total, clear } = useCart();
  return <div className="store-page" dir="rtl"><SiteHeader /><main className="store-container">
    <div className="page-intro"><span>انتخاب‌های شما</span><h1>سبد خرید</h1><p>محصولات انتخاب‌شده را بررسی کنید.</p></div>
    {!items.length ? <div className="empty-state"><h2>سبد خرید شما خالی است</h2><p>برای دیدن محصولات به فروشگاه سر بزنید.</p><Link className="primary-button" to="/shop">رفتن به فروشگاه</Link></div> : <div className="cart-layout"><div className="cart-items">{items.map(item => <article className="cart-item" key={item.id}><img src={item.image} alt={item.title} /><div className="cart-item__info"><h3>{item.title}</h3><strong>{formatPrice(item.price)}</strong><div className="quantity-control"><button aria-label="کاهش تعداد" onClick={() => setQuantity(item.id, item.quantity - 1)}>−</button><span>{item.quantity}</span><button aria-label="افزایش تعداد" onClick={() => setQuantity(item.id, item.quantity + 1)}>+</button></div></div><button className="remove-button" onClick={() => remove(item.id)}>حذف</button></article>)}</div><aside className="cart-summary"><h2>خلاصه سفارش</h2><div><span>تعداد کالا</span><strong>{items.reduce((sum, item) => sum + item.quantity, 0)}</strong></div><div><span>جمع اقلام دارای قیمت</span><strong>{formatPrice(total)}</strong></div><p>محصولاتی که قیمت آن‌ها نیازمند استعلام است، در جمع کل محاسبه نشده‌اند.</p><Link className="primary-button" to="/contact">ثبت درخواست سفارش</Link><button className="text-button" onClick={clear}>خالی کردن سبد</button></aside></div>}
  </main><SiteFooter /></div>;
}
