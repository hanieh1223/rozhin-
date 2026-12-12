import React from 'react';
import { Link, useParams } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import { products, formatPrice } from '../data/products.js';
import { useCart } from '../context/CartContext.jsx';
import '../styles/store.css';

export default function ProductPage() {
  const { productId } = useParams();
  const product = products.find(item => item.id === productId);
  const { add } = useCart();
  if (!product) return <div className="store-page" dir="rtl"><SiteHeader /><main className="empty-state"><h1>محصول پیدا نشد</h1><Link to="/shop">بازگشت به فروشگاه</Link></main><SiteFooter /></div>;
  return <div className="store-page" dir="rtl"><SiteHeader /><main className="store-container">
    <div className="breadcrumbs"><Link to="/">خانه</Link><span>/</span><Link to="/shop">فروشگاه</Link><span>/</span><span>{product.title}</span></div>
    <section className="product-detail"><div className="product-detail__image"><img src={product.image} alt={product.title} /></div><div className="product-detail__info"><span className="eyebrow">{product.categoryTitle}</span><h1>{product.title}</h1><p>{product.description}</p><strong className="detail-price">{formatPrice(product.price)}</strong>{product.price > 0 ? <button className="primary-button" onClick={() => add(product)}>افزودن به سبد خرید</button> : <Link className="primary-button" to="/contact">استعلام قیمت و موجودی</Link>}<div className="detail-note">قیمت و موجودی برخی مدل‌ها ممکن است تغییر کند. برای اطمینان از شرایط سفارش، با ما در تماس باشید.</div></div></section>
  </main><SiteFooter /></div>;
}
