import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {slides,services,articles,categories as fallbackCategories} from '../../data/storeData.js';
import SectionHeading from '../SectionHeading.jsx';
import Button from '../ui/Button.jsx';
import IconButton from '../ui/IconButton.jsx';
const categoryImages={service:'/img/cervis.jpg','half-set':'/img/nimset.jpg',bracelet:'/img/dastband.jpg','ring-band':'/img/halghe.jpg',ring:'/img/angoshtar.jpg'};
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
export function CategoryGrid({categories=[]}){
 const items=categories.length?categories:fallbackCategories.map((item,index)=>({id:item.title,slug:['service','half-set','bracelet','ring-band','ring'][index],name:item.title}));
 return <nav className="category-grid" aria-label="دسته‌بندی محصولات">{items.map((item,i)=>{const image=categoryImages[item.slug]||'/img/mahsoljpg.jpg';return <Link key={item.id||item.slug} className={`category-tile category-tile--${i+1}`} to={`/shop?category=${encodeURIComponent(item.slug)}`} style={{backgroundImage:`linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.58)),url("${image}")`}}><span>{item.name}</span></Link>})}</nav>;
}
export function ServiceGrid(){return <section className="service-grid page-container" aria-label="خدمات روژین">{services.map(s=><article className="service-card" key={s.id}><span className="service-card__icon" aria-hidden="true">{s.icon}</span><h2>{s.title}</h2><p>{s.description}</p><a href="#contact">بیشتر بدانید <span aria-hidden="true">←</span></a></article>)}</section>}
export function ArticleGrid(){return <section className="article-section page-container" id="articles" aria-labelledby="articles-heading"><SectionHeading id="articles-heading" title="اخبار و مقالات"/><div className="article-grid">{articles.map(a=><article className="article-card" key={a.id}><img src={a.image} alt={a.imageAlt} loading="lazy" decoding="async"/><div className="article-card__content"><h3>{a.title}</h3><p>{a.excerpt}</p><a href="#contact">ارتباط با روژین</a></div></article>)}</div></section>}
