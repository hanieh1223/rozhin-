import React from 'react';
import {Link} from 'react-router-dom';
import {useCart} from '../context/CartContext.jsx';
import {formatPrice,parsePrice} from '../utils/price.js';
import Button from '../components/ui/Button.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import {HomeHeader} from '../components/SiteHeader.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import './cart.css';

export default function CartPage(){
 const {items,count,removeFromCart,setQuantity}=useCart();
 const total=items.reduce((sum,item)=>sum+parsePrice(item.product.price)*item.quantity,0);
 usePageMeta('سبد خرید | جواهرات روژین','مرور محصولات انتخاب‌شده در سبد خرید فروشگاه روژین.', { robots: 'noindex,nofollow' });
 return <div className="store-page" dir="rtl">
  <HomeHeader cartCount={count}/>
  <main id="main-content" className="cart-page page-container">
   <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link to="/">صفحه اصلی</Link><span>/</span><span>سبد خرید</span></nav>
   <header className="cart-page__header"><div><p className="eyebrow">خرید شما</p><h1>سبد خرید</h1></div><span>{count} عدد محصول</span></header>
   {!items.length?<section className="cart-empty"><div aria-hidden="true" className="cart-empty__icon">◇</div><h2>سبد خرید شما خالی است</h2><p>می‌توانید محصولات فروشگاه را مشاهده و به سبد اضافه کنید.</p><Link className="ui-button ui-button--primary" to="/shop">مشاهده فروشگاه</Link></section>:
    <div className="cart-layout">
     <section className="cart-items" aria-label="محصولات سبد خرید">
      {items.map(({product,quantity})=><article className="cart-item" key={product.id}>
       <Link to={`/product/${product.id}`} className="cart-item__image"><img src={product.image} alt={product.name} loading="lazy" decoding="async"/></Link>
       <div className="cart-item__details"><Link to={`/product/${product.id}`}><h2>{product.name}</h2></Link><p>کد: <bdi>{product.id}</bdi></p><strong><bdi>{product.price}</bdi> تومان</strong></div>
       <div className="cart-item__actions"><span className="cart-item__quantity-label">تعداد</span><div className="cart-item__quantity"><Button variant="secondary" aria-label="افزایش تعداد" onClick={()=>setQuantity(product.id,quantity+1)}>+</Button><output aria-live="polite">{quantity}</output><Button variant="secondary" aria-label="کاهش تعداد" disabled={quantity<=1} onClick={()=>setQuantity(product.id,quantity-1)}>−</Button></div><Button variant="ghost" onClick={()=>removeFromCart(product.id)}>حذف</Button></div>
      </article>)}
     </section>
     <aside className="cart-summary"><h2>خلاصه سفارش</h2><div><span>تعداد اقلام</span><strong>{count}</strong></div><div className="cart-summary__total"><span>جمع قیمت درج‌شده</span><strong><bdi>{formatPrice(total)}</bdi> تومان</strong></div><p>این مبلغ تقریبی است. مبلغ نهایی در زمان ثبت سفارش از دیتابیس و با فرمول قیمت‌گذاری آموزشی محاسبه می‌شود؛ هزینه ارسال نیز بر اساس روش انتخابی و پرداخت در محیط شبیه‌سازی انجام خواهد شد.</p><Link className="ui-button ui-button--primary cart-summary__pay" to="/checkout">ادامه و ثبت سفارش</Link><Link to="/shop" className="cart-summary__continue">ادامه خرید</Link></aside>
    </div>}
  </main>
  <SiteFooter/>
 </div>;
}
