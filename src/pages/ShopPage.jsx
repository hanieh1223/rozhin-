import React, { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { categories, products } from '../data/products.js';
import { useCart } from '../context/CartContext.jsx';
import '../styles/store.css';

export default function ShopPage() {
  const location = useLocation();
  const initialQuery = new URLSearchParams(location.search).get('q') || '';
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState(initialQuery);
  const { add } = useCart();
  const visible = useMemo(() => products.filter(product => (category === 'all' || product.category === category) && product.title.includes(query.trim())), [category, query]);
  return <div className="store-page" dir="rtl"><SiteHeader />
    <main className="store-container">
      <div className="page-intro"><span>مجموعه روژین</span><h1>فروشگاه جواهرات</h1><p>مدل مورد علاقه‌تان را از میان مجموعه روژین پیدا کنید.</p></div>
      <div className="shop-toolbar"><div className="category-filters" aria-label="فیلتر دسته‌بندی">{categories.map(item => <button key={item.id} className={category === item.id ? 'is-active' : ''} onClick={() => setCategory(item.id)}>{item.title}</button>)}</div><label className="shop-search"><span>جستجو</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="نام محصول..." /></label></div>
      {visible.length ? <div className="product-grid">{visible.map(product => <ProductCard key={product.id} product={product} onAdd={add} />)}</div> : <div className="empty-state"><h2>محصولی پیدا نشد</h2><p>عبارت جستجو یا دسته‌بندی را تغییر دهید.</p><button onClick={() => { setCategory('all'); setQuery(''); }}>نمایش همه محصولات</button></div>}
    </main><SiteFooter /></div>;
}
