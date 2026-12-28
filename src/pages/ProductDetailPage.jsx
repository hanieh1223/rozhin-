import React from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import useProducts from '../hooks/useProducts.js';
import {useCart} from '../context/CartContext.jsx';
import Notice from '../components/ui/Notice.jsx';
import Button from '../components/ui/Button.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HomeHeader} from '../components/SiteHeader.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './product-detail.css';

export default function ProductDetailPage(){
 const {productId}=useParams();
 const navigate=useNavigate();
 const {products,isLoading,error}=useProducts();
 const product=products.find(item=>item.id===productId);
 const {count,addToCart}=useCart();
 usePageMeta(product?`${product.name} | جواهرات روژین`:'محصول | روژین',product?`مشاهده اطلاعات موجود درباره ${product.name} در فروشگاه جواهرات روژین.`:'اطلاعات محصول در فروشگاه روژین.', { robots: product ? 'index,follow' : 'noindex,nofollow' });
 if(isLoading)return <div dir="rtl" className="store-page"><HomeHeader cartCount={count}/><main id="main-content" className="product-not-found page-container"><Notice title="در حال دریافت اطلاعات محصول">کمی صبر کنید…</Notice></main><SiteFooter/></div>;
 if(error)return <div dir="rtl" className="store-page"><HomeHeader cartCount={count}/><main id="main-content" className="product-not-found page-container"><Notice variant="error" title="دریافت اطلاعات محصول ناموفق بود">{error}</Notice><Button onClick={()=>navigate(0)} variant="secondary">تلاش دوباره</Button></main><SiteFooter/></div>;
 if(!product)return <div dir="rtl" className="store-page"><HomeHeader cartCount={count}/><main id="main-content" className="product-not-found page-container"><h1>محصول پیدا نشد</h1><p>ممکن است این محصول حذف شده یا نشانی آن نادرست باشد.</p><Button onClick={()=>navigate(-1)} variant="secondary">بازگشت</Button> <Link to="/shop">مشاهده فروشگاه</Link></main><SiteFooter/></div>;
 return <div className="store-page" dir="rtl">
  <HomeHeader cartCount={count}/>
  <main id="main-content" className="product-detail page-container">
   <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link to="/">صفحه اصلی</Link><span>/</span><Link to="/shop">فروشگاه</Link><span>/</span><span>{product.name}</span></nav>
   <div className="product-detail__layout">
    <div className="product-detail__image"><img src={product.image} alt={product.name} decoding="async" fetchPriority="high"/></div>
    <section className="product-detail__info">
     <p className="eyebrow">{product.category}</p>
     <h1>{product.name}</h1>
     <p className="product-detail__code">کد محصول: <bdi>{product.sku||product.id}</bdi></p>
     <div className="product-detail__price"><span>قیمت درج‌شده</span><strong><bdi>{product.price}</bdi> تومان</strong></div>
     <dl className="product-detail__specs">
      {product.weightGram!==null&&<div><dt>وزن</dt><dd><bdi>{product.weightGram}</bdi> گرم</dd></div>}
      {product.karat!==null&&<div><dt>عیار</dt><dd><bdi>{product.karat}</bdi></dd></div>}
      {product.laborFeeRial!==null&&<div><dt>اجرت ساخت (ریال)</dt><dd><bdi>{new Intl.NumberFormat('fa-IR').format(product.laborFeeRial)}</bdi></dd></div>}
      <div><dt>وضعیت موجودی</dt><dd>{product.available?'موجود':'ناموجود'}</dd></div>
     </dl>
     {product.description&&<p className="product-detail__notice">{product.description}</p>}
     <Button className="product-detail__add" disabled={!product.available} onClick={()=>addToCart(product)}>{product.available?'افزودن به سبد خرید':'ناموجود'}</Button>
     <Link className="product-detail__back" to="/shop">بازگشت به فروشگاه</Link>
    </section>
   </div>
  </main>
  <SiteFooter/>
 </div>;
}
