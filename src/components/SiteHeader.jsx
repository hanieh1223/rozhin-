import React,{useState} from 'react';
import {Link} from 'react-router-dom';
function CartIcon(){return <svg aria-hidden="true" viewBox="0 0 256 256" width="25" height="25" fill="currentColor"><path d="M222.14 58.87A8 8 0 0 0 216 56H54.68l-4.89-26.86A16 16 0 0 0 34.05 16H16a8 8 0 0 0 0 16h18l25.56 140.29a24 24 0 0 0 5.33 11.27 28 28 0 1 0 44.4 8.44h45.42A27.75 27.75 0 0 0 152 204a28 28 0 1 0 28-28H83.17a8 8 0 0 1-7.87-6.57L72.13 152h116a24 24 0 0 0 23.61-19.71l12.16-66.86a8 8 0 0 0-1.76-6.56ZM96 204a12 12 0 1 1-12-12 12 12 0 0 1 12 12Zm96 0a12 12 0 1 1-12-12 12 12 0 0 1 12 12Zm4-74.57a8 8 0 0 1-7.9 6.57H69.22L57.59 72h148.82Z"/></svg>}
function HeaderContent({about=false}){
 const [menuOpen,setMenuOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false);
 const close=()=>setMenuOpen(false);
 const items=[{label:'روژین',to:'/'},{label:'فروشگاه',to:'/#categories',children:['انگشتر','گردنبند','گوشواره']},{label:'وبلاگ',to:'/#articles'},{label:'درباره ما',to:'/about'},{label:'تماس با ما',to:'/#contact'},{label:'ورود',to:'/about#register'}];
 return <header className={`header site-header ${about?'site-header--about':''}`}>
 <button className="mobile-menu-toggle" type="button" aria-label="باز و بسته کردن منو" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'×':'☰'}</button>
 <nav className={`main-nav ${menuOpen?'is-open':''}`} aria-label="منوی اصلی"><ul className="nav-links">{items.map(item=><li key={item.label} className={item.children?'has-dropdown':''}><Link to={item.to} onClick={close}>{item.label}</Link>{item.children&&<ul className="nav-dropdown">{item.children.map(child=><li key={child}><Link to="/#categories" onClick={close}>{child}</Link></li>)}</ul>}</li>)}</ul></nav>
 <div className="header-tools"><div className={`header-search ${searchOpen?'is-open':''}`}>{searchOpen&&<input autoFocus type="search" aria-label="جستجو" placeholder="جستجو..." onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('products')?.scrollIntoView({behavior:'smooth'});}}}/>}<button type="button" aria-label="نمایش جستجو" onClick={()=>setSearchOpen(v=>!v)}><svg viewBox="0 0 256 256" width="24" height="24" fill="currentColor"><path d="M229.66 218.34 179.59 168.28a88.1 88.1 0 1 0-11.31 11.31l50.06 50.07a8 8 0 0 0 11.32-11.32ZM40 112a72 72 0 1 1 72 72 72.08 72.08 0 0 1-72-72Z"/></svg></button></div><Link to="/#products" className="header-cart" aria-label="مشاهده محصولات"><CartIcon/></Link></div>
 <Link to="/" className="site-logo" aria-label="صفحه اصلی روژین"><img className="img_heder_logo" src="/img/logo.png" alt="جواهرات روژین"/></Link></header>;
}
export function HomeHeader(){return <HeaderContent/>}
export function AboutHeader(){return <HeaderContent about/>}
export default HeaderContent;