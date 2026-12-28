import React,{useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useCart} from '../context/CartContext.jsx';
import useProducts from '../hooks/useProducts.js';
import useCategories from '../hooks/useCategories.js';
import Notice from '../components/ui/Notice.jsx';
import ProductSection from '../components/product/ProductSection.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Button from '../components/ui/Button.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HomeHeader} from '../components/SiteHeader.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import GoldPriceTicker from '../components/store/GoldPriceTicker.jsx';
import '../components/store/gold-price-ticker.css';
import './shop.css';
export default function ShopPage(){
 const [params,setParams]=useSearchParams();
 const [query,setQuery]=useState(params.get('q')||'');
 const [debouncedQuery,setDebouncedQuery]=useState(params.get('q')||'');
 const [category,setCategory]=useState(params.get('category')||'');
 const [sort,setSort]=useState('featured');
 const {categories,isLoading:categoriesLoading,error:categoriesError}=useCategories();
 useEffect(()=>{setQuery(params.get('q')||'');setCategory(params.get('category')||'')},[params]);
 useEffect(()=>{const timer=window.setTimeout(()=>setDebouncedQuery(query.trim()),300);return()=>window.clearTimeout(timer)},[query]);
 useEffect(()=>{setParams(current=>{const next=new URLSearchParams(current);if(debouncedQuery)next.set('q',debouncedQuery);else next.delete('q');return next.toString()===current.toString()?current:next},{replace:true})},[debouncedQuery,setParams]);
 const apiSort=sort==='price-asc'?'price_asc':sort==='price-desc'?'price_desc':'featured';
 const {products,isLoading,error}=useProducts({query:debouncedQuery,sort:apiSort,category});
 const [favorites,setFavorites]=useState(()=>{try{const saved=JSON.parse(window.localStorage.getItem('rozhin-favorites')||'[]');return new Set(Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[])}catch{return new Set()}});
 useEffect(()=>{try{window.localStorage.setItem('rozhin-favorites',JSON.stringify([...favorites]))}catch{/* Favorites remain available in memory when storage is blocked. */}},[favorites]);
 const {count,addToCart}=useCart();
 usePageMeta('فروشگاه طلا و جواهر روژین','مشاهده و جست‌وجو در محصولات فروشگاه جواهرات روژین.');
 const toggleFavorite=id=>setFavorites(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next});
 const updateQuery=value=>setQuery(value);
 const chooseCategory=value=>{setCategory(value);const next=new URLSearchParams(params);value?next.set('category',value):next.delete('category');setParams(next,{replace:true})};
 const activeCategory=categories.find(item=>item.slug===category);
 return <div className="store-page" dir="rtl">
  <a className="skip-link" href="#shop-main">رفتن به محتوای اصلی</a><HomeHeader cartCount={count}/>
  <main id="shop-main" className="shop-page page-container">
   <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link to="/">صفحه اصلی</Link><span aria-hidden="true">/</span><span>فروشگاه</span></nav>
   <GoldPriceTicker/><header className="shop-page__header"><div><p className="eyebrow">مجموعه روژین</p><h1>فروشگاه طلا و جواهر</h1><p>محصول موردنظرتان را از میان مجموعه موجود پیدا کنید.</p></div><span className="shop-page__count">{products.length} محصول</span></header>
   <section className="shop-toolbar" aria-label="فیلتر محصولات">
    <div className="shop-toolbar__search"><label htmlFor="shop-search">جست‌وجوی محصول</label><Input id="shop-search" type="search" value={query} onChange={e=>updateQuery(e.target.value)} placeholder="نام، دسته یا کد محصول"/></div>
    <div className="shop-toolbar__sort"><label htmlFor="shop-sort">مرتب‌سازی</label><Select id="shop-sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">پیش‌فرض</option><option value="price-asc">ارزان‌ترین</option><option value="price-desc">گران‌ترین</option></Select></div>
   </section>
   <div className="shop-categories" aria-label="دسته‌بندی محصولات">
    <Button variant={!category?'primary':'secondary'} type="button" aria-pressed={!category} onClick={()=>chooseCategory('')}>همه</Button>
    {categories.map(item=><Button key={item.id} variant={category===item.slug?'primary':'secondary'} type="button" aria-pressed={category===item.slug} onClick={()=>chooseCategory(item.slug)}>{item.name}</Button>)}
   </div>
   {categoriesError&&<Notice variant="error" title="دریافت دسته‌بندی‌ها ناموفق بود">{categoriesError}</Notice>}
   {error&&<Notice variant="error" title="بارگذاری محصولات ناموفق بود">{error} آدرس API را بررسی کنید یا با مدیر سایت تماس بگیرید.</Notice>}
   {(isLoading||categoriesLoading)?<Notice title="در حال دریافت اطلاعات">کمی صبر کنید…</Notice>:products.length?<ProductSection id="shop-products" title={activeCategory?.name||'محصولات'} description="برای مشاهده اطلاعات هر محصول وارد صفحه آن شوید." products={products} favorites={favorites} onFavorite={toggleFavorite} onAdd={addToCart}/>:!error?<div className="shop-empty"><h2>محصولی پیدا نشد</h2><p>عبارت جست‌وجو یا دسته‌بندی انتخاب‌شده را تغییر دهید.</p><Button variant="secondary" onClick={()=>{setQuery('');setCategory('');setParams({})}}>پاک کردن فیلترها</Button></div>:null}
  </main><SiteFooter/>
 </div>;
}
