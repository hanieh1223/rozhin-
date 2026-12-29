import React,{useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import IconButton from './ui/IconButton.jsx';
import Input from './ui/Input.jsx';
function CartIcon(){return <svg aria-hidden="true" viewBox="0 0 256 256" width="24" height="24" fill="currentColor"><path d="M222.14 58.87A8 8 0 0 0 216 56H54.68l-4.89-26.86A16 16 0 0 0 34.05 16H16a8 8 0 0 0 0 16h18l25.56 140.29a24 24 0 0 0 5.33 11.27 28 28 0 1 0 44.4 8.44h45.42A27.75 27.75 0 0 0 152 204a28 28 0 1 0 28-28H83.17a8 8 0 0 1-7.87-6.57L72.13 152h116a24 24 0 0 0 23.61-19.71l12.16-66.86a8 8 0 0 0-1.76-6.56ZM96 204a12 12 0 1 1-12-12 12 12 0 0 1 12 12Zm96 0a12 12 0 1 1-12-12 12 12 0 0 1 12 12Zm4-74.57a8 8 0 0 1-7.9 6.57H69.22L57.59 72h148.82Z"/></svg>}
function HeaderContent({about=false,cartCount=0}){
 const [menuOpen,setMenuOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[search,setSearch]=useState('');
 const navigate=useNavigate(),close=()=>setMenuOpen(false);
 const items=[['روژین','/'],['فروشگاه','/shop'],['وبلاگ','/#articles'],['درباره ما','/about'],['تماس با ما','/#contact'],['حساب کاربری','/account']];
 const submitSearch=e=>{e.preventDefault();const q=search.trim();navigate(q?`/shop?q=${encodeURIComponent(q)}`:'/shop');close()};
 return <><a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a><header className={`header site-header ${about?'site-header--about':''}`}>
  <IconButton className="mobile-menu-toggle" type="button" aria-label="باز و بسته کردن منو" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'×':'☰'}</IconButton>
  <nav id="primary-navigation" className={`main-nav ${menuOpen?'is-open':''}`} aria-label="منوی اصلی"><ul className="nav-links">{items.map(([label,to])=><li key={label}><Link to={to} onClick={close}>{label}</Link></li>)}</ul></nav>
  <div className="header-tools">
   <form className={`header-search ${searchOpen?'is-open':''}`} role="search" onSubmit={submitSearch}>
    {searchOpen&&<Input autoFocus type="search" aria-label="جست‌وجوی محصولات" placeholder="نام یا کد محصول..." value={search} onChange={e=>setSearch(e.target.value)}/>}
    <IconButton type={searchOpen?'submit':'button'} aria-label={searchOpen?'جست‌وجو':'نمایش جست‌وجو'} onClick={()=>{if(!searchOpen)setSearchOpen(true)}}><svg aria-hidden="true" viewBox="0 0 256 256" width="24" height="24" fill="currentColor"><path d="M229.66 218.34 179.59 168.28a88.1 88.1 0 1 0-11.31 11.31l50.06 50.07a8 8 0 0 0 11.32-11.32ZM40 112a72 72 0 1 1 72 72 72.08 72.08 0 0 1-72-72Z"/></svg></IconButton>
   </form>
   {!about&&<Link to="/cart" className="header-cart" aria-label={`سبد خرید، ${cartCount} محصول`}><CartIcon/>{cartCount>0&&<span className="header-cart__count">{cartCount}</span>}</Link>}
  </div>
  <Link to="/" className="site-logo" aria-label="صفحه اصلی روژین"><img className="img_heder_logo" src="/img/logo.png" alt="جواهرات روژین" width="112" height="68"/></Link>
 </header></>;
}
export function HomeHeader({cartCount=0}){return <HeaderContent cartCount={cartCount}/>}
export function AboutHeader(){return <HeaderContent about/>}
export default HeaderContent;