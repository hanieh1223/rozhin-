import React from 'react';
import {useNavigate} from 'react-router-dom';
import {Link,useParams} from 'react-router-dom';
import {allProducts} from '../data/storeData.js';
import {useCart} from '../context/CartContext.jsx';
import Button from '../components/ui/Button.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HomeHeader} from '../components/SiteHeader.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './product-detail.css';

export default function ProductDetailPage(){
 const {productId}=useParams();
 const navigate=useNavigate();
 const product=allProducts.find(item=>item.id===productId);
 const {count,addToCart}=useCart();
 usePageMeta(product?`${product.name} | جواهرات روژین`:'محصول پیدا نشد | روژین',product?`مشاهده اطلاعات موجود درباره ${product.name} در فروشگاه جواهرات روژین.`:'محصول موردنظر در فروشگاه روژین پیدا نشد.');
 if(!product)return <div dir="rtl" className="store-page"><HomeHeader cartCount={count}/><main className="product-not-found page-container"><h1>محصول پیدا نشد</h1><p>ممکن است این محصول حذف شده یا نشانی آن نادرست باشد.</p><Button onClick={()=>navigate(-1)} variant="secondary">بازگشت</Button> <Link to="/shop">مشاهده فروشگاه</Link></main><SiteFooter/></div>;
 return <div className="store-page" dir="rtl">
  <HomeHeader cartCount={count}/>
  <main className="product-detail page-container">
   <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link to="/">صفحه اصلی</Link><span>/</span><Link to="/shop">فروشگاه</Link><span>/</span><span>{product.name}</span></nav>
   <div className="product-detail__layout">
    <div className="product-detail__image"><img src={product.image} alt={product.name}/></div>
    <section className="product-detail__info">
     <p className="eyebrow">{product.category}</p>
     <h1>{product.name}</h1>
     <p className="product-detail__code">کد محصول: <bdi>{product.id}</bdi></p>
     <div className="product-detail__price"><span>قیمت درج‌شده</span><strong><bdi>{product.price}</bdi> تومان</strong></div>
     <p className="product-detail__notice">اطلاعات وزن، عیار، اجرت ساخت و موجودی این محصول هنوز در سامانه ثبت نشده است. برای دریافت مشخصات قطعی، لازم است اطلاعات محصول از پنل مدیریت تکمیل شود.</p>
     <Button className="product-detail__add" onClick={()=>addToCart(product)}>افزودن به سبد خرید</Button>
     <Link className="product-detail__back" to="/shop">بازگشت به فروشگاه</Link>
    </section>
   </div>
  </main>
  <SiteFooter/>
 </div>;
}
