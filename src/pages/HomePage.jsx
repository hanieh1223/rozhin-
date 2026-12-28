import React,{useMemo,useState} from 'react';
import {useCart} from '../context/CartContext.jsx';
import {useSearchParams} from 'react-router-dom';
import {HomeHeader} from '../components/SiteHeader.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HeroCarousel,CategoryGrid,ServiceGrid,ArticleGrid} from '../components/home/HomeSections.jsx';
import ProductSection from '../components/product/ProductSection.jsx';
import useProducts from '../hooks/useProducts.js';
import useCategories from '../hooks/useCategories.js';
import Notice from '../components/ui/Notice.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import GoldPriceTicker from '../components/store/GoldPriceTicker.jsx';
import '../components/store/gold-price-ticker.css';
import './home.css';
export default function HomePage(){
 const [params]=useSearchParams(),[favorites,setFavorites]=useState(()=>new Set()),[feedback,setFeedback]=useState('');
 const {count,addToCart}=useCart(),query=params.get('q')?.trim()||'';
 const {products,isLoading,error}=useProducts({query});
 const {categories,isLoading:categoriesLoading,error:categoriesError}=useCategories();
 usePageMeta('جواهرات روژین | فروشگاه طلا و جواهر','مشاهده مجموعه جواهرات روژین، دسته‌بندی محصولات، خدمات طراحی و اطلاعات تماس.');
 const featured=useMemo(()=>products.filter(product=>product.isFeatured).slice(0,3),[products]),latest=useMemo(()=>products.slice(0,4),[products]);
 const toggleFavorite=id=>setFavorites(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next});
 const addProduct=product=>{addToCart(product);setFeedback(`«${product.name}» به سبد خرید اضافه شد.`)};
 return <div className="home-page" dir="rtl"><a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a><HomeHeader cartCount={count}/><main id="main-content"><HeroCarousel/><div className="page-container" style={{marginBlock:'24px'}}><GoldPriceTicker/></div><CategoryGrid categories={categories}/>{categoriesError&&<div className="page-container"><Notice variant="error" title="دریافت دسته‌بندی‌ها ناموفق بود">{categoriesError}</Notice></div>}{categoriesLoading&&<div className="page-container"><Notice title="در حال دریافت دسته‌بندی‌ها">کمی صبر کنید…</Notice></div>}{query&&<p className="search-summary page-container" role="status">نتایج جست‌وجو برای «{params.get('q')}»</p>}{error&&<div className="page-container"><Notice variant="error" title="دریافت محصولات با خطا روبه‌رو شد">{error}</Notice></div>}{isLoading&&<div className="page-container"><Notice title="در حال دریافت محصولات">کمی صبر کنید…</Notice></div>}{featured.length>0&&<ProductSection id="products" title="پیشنهادات ویژه" description="منتخبی از محصولات جواهرات روژین" products={featured} favorites={favorites} onFavorite={toggleFavorite} onAdd={addProduct}/>}<ProductSection id="latest-products" title="آخرین محصولات" products={latest} favorites={favorites} onFavorite={toggleFavorite} onAdd={addProduct}/><ServiceGrid/><ArticleGrid/><p className="store-feedback page-container" role="status" aria-live="polite">{feedback}</p></main><SiteFooter/></div>;
}
