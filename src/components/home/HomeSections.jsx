import React,{useEffect,useState} from 'react';
import {slides,categories,services,articles} from '../../data/storeData.js';
import SectionHeading from '../SectionHeading.jsx';
import Button from '../ui/Button.jsx';
import IconButton from '../ui/IconButton.jsx';
export function HeroCarousel(){
 const [active,setActive]=useState(0),[paused,setPaused]=useState(false);
 useEffect(()=>{if(paused)return undefined;const id=window.setInterval(()=>setActive(v=>(v+1)%slides.length),5000);return()=>window.clearInterval(id)},[paused]);
 const move=step=>setActive(v=>(v+step+slides.length)%slides.length);
 return <section className="hero-carousel" aria-label="تصاویر منتخب روژین" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false)}}>
  <div>{slides.map((slide,i)=><div key={slide.src} hidden={i!==active}><img src={slide.src} alt={slide.alt} fetchPriority={i===0?'high':'auto'}/></div>)}</div>
  <IconButton variant="secondary" type="button" className="hero-carousel__arrow hero-carousel__arrow--previous" onClick={()=>move(-1)} aria-label="تصویر قبلی">›</IconButton>
  <IconButton type="button" className="hero-carousel__arrow hero-carousel__arrow--next" onClick={()=>move(1)} aria-label="تصویر بعدی">‹</IconButton>
  <div className="hero-carousel__dots" role="group" aria-label="انتخاب تصویر">{slides.map((s,i)=><Button variant="ghost" type="button" key={s.src} className={`hero-carousel__dot ${i===active?'is-active':''}`} aria-label={`نمایش تصویر ${i+1}`} aria-pressed={i===active} onClick={()=>setActive(i)}/>)}</div>
  <Button type="button" variant="secondary" className="hero-carousel__pause" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?'ادامه نمایش':'توقف نمایش'}</Button>
 </section>;
}
export function CategoryGrid(){return <nav className="category-grid" aria-label="دسته‌بندی محصولات">{categories.map((c,i)=><a key={c.title} className={`category-tile category-tile--${i+1}`} href="#products" style={{backgroundImage:`linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.58)),url("${c.image}")`}}><span>{c.title}</span></a>)}</nav>}
function Heart({filled}){return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7"><path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 5.9l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.3 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>}
export function ProductCard({product,favorite,onFavorite,onAdd}){
 return <article className="product-card"><div className="product-card__media"><img src={product.image} alt={product.name} loading="lazy"/><IconButton variant="secondary" type="button" className={`product-card__favorite ${favorite?'is-active':''}`} aria-label={favorite?`حذف ${product.name} از علاقه‌مندی‌ها`:`افزودن ${product.name} به علاقه‌مندی‌ها`} aria-pressed={favorite} onClick={()=>onFavorite(product.id)}><Heart filled={favorite}/></IconButton></div><div className="product-card__body"><h3>{product.name}</h3><p className="product-card__price"><bdi>{product.price}</bdi> <span>تومان</span></p><Button variant="secondary" className="product-card__add" type="button" onClick={()=>onAdd(product)}>افزودن به سبد</Button></div></article>;
}
export function ProductSection({id,title,description,products,favorites,onFavorite,onAdd}){
 return <section className="product-section page-container" id={id} aria-labelledby={`${id}-heading`}><SectionHeading id={`${id}-heading`} title={title} description={description}/>{products.length?<div className="product-grid">{products.map(p=><ProductCard key={p.id} product={p} favorite={favorites.has(p.id)} onFavorite={onFavorite} onAdd={onAdd}/>)}</div>:<p className="empty-state">محصولی با این مشخصات پیدا نشد.</p>}</section>;
}
export function ServiceGrid(){return <section className="service-grid page-container" aria-label="خدمات روژین">{services.map(s=><article className="service-card" key={s.id}><span className="service-card__icon" aria-hidden="true">{s.icon}</span><h2>{s.title}</h2><p>{s.description}</p><a href="#contact">بیشتر بدانید <span aria-hidden="true">←</span></a></article>)}</section>}
export function ArticleGrid(){return <section className="article-section page-container" id="articles" aria-labelledby="articles-heading"><SectionHeading id="articles-heading" title="اخبار و مقالات"/><div className="article-grid">{articles.map(a=><article className="article-card" key={a.id}><img src={a.image} alt={a.imageAlt} loading="lazy"/><div className="article-card__content"><h3>{a.title}</h3><p>{a.excerpt}</p><a href="#contact">ادامه مطلب</a></div></article>)}</div></section>}