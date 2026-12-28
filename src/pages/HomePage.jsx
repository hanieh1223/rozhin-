import React,{useMemo,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {HomeHeader} from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HeroCarousel,CategoryGrid,ServiceGrid,ArticleGrid} from '../components/home/HomeSections.jsx';
import ProductSection from '../components/product/ProductSection.jsx';
import {featuredProducts,latestProducts} from '../data/storeData.js';
import usePageMeta from '../hooks/usePageMeta.js';
import './home.css';
export default function HomePage(){
 const [params]=useSearchParams(),[cart,setCart]=useState([]),[favorites,setFavorites]=useState(()=>new Set()),[feedback,setFeedback]=useState('');
 const query=params.get('q')?.trim().toLocaleLowerCase('fa')||'';
 usePageMeta('جواهرات روژین | فروشگاه طلا و جواهر','مشاهده مجموعه جواهرات روژین، دسته‌بندی محصولات، خدمات طراحی و اطلاعات تماس.');
 const filter=items=>!query?items:items.filter(p=>`${p.name} ${p.category} ${p.id}`.toLocaleLowerCase('fa').includes(query));
 const featured=useMemo(()=>filter(featuredProducts),[query]),latest=useMemo(()=>filter(latestProducts),[query]);
 const toggleFavorite=id=>setFavorites(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next});
 const addToCart=product=>{setCart(current=>[...current,product]);setFeedback(`«${product.name}» به سبد نمایشی اضافه شد. برای ثبت سفارش واقعی، اتصال بک‌اند لازم است.`)};
 return <div className="home-page" dir="rtl"><a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a><HomeHeader cartCount={cart.length}/><main id="main-content"><HeroCarousel/><CategoryGrid/>{query&&<p className="search-summary page-container" role="status">نتایج جست‌وجو برای «{params.get('q')}»</p>}<ProductSection id="products" title="پیشنهادات ویژه" description="منتخبی از محصولات جواهرات روژین" products={featured} favorites={favorites} onFavorite={toggleFavorite} onAdd={addToCart}/><ProductSection id="latest-products" title="آخرین محصولات" products={latest} favorites={favorites} onFavorite={toggleFavorite} onAdd={addToCart}/><ServiceGrid/><ArticleGrid/><p className="store-feedback page-container" role="status" aria-live="polite">{feedback}</p></main><SiteFooter/></div>;
}