import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';

function HeaderContent({ about = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { count } = useCart();
  const links = [
    { to: '/', label: 'خانه' },
    { to: '/shop', label: 'فروشگاه' },
    { to: '/about', label: 'درباره روژین' },
    { to: '/contact', label: 'تماس با ما' },
  ];
  const submitSearch = (event) => {
    event.preventDefault();
    window.location.href = query.trim() ? '/shop?q=' + encodeURIComponent(query.trim()) : '/shop';
  };
  return (
    <header className={`site-header header ${about ? 'site-header--about' : ''}`}>
      <button className="menu-toggle" type="button" aria-label="باز کردن منو" aria-expanded={menuOpen} onClick={() => setMenuOpen(v => !v)}>☰</button>
      <nav className={menuOpen ? 'site-nav is-open' : 'site-nav'} aria-label="ناوبری اصلی">
        {links.map(link => <NavLink key={link.to} to={link.to} end={link.to === '/'} onClick={() => setMenuOpen(false)}>{link.label}</NavLink>)}
      </nav>
      <Link to="/" className="site-brand" aria-label="صفحه اصلی جواهرات روژین">
        <img src="/img/logo.png" alt="جواهرات روژین" />
      </Link>
      <div className="site-actions">
        <button type="button" className="icon-action" aria-label="جستجو" onClick={() => setSearchOpen(v => !v)}>⌕</button>
        <Link to="/cart" className="cart-action" aria-label={`سبد خرید، ${count} کالا`}>سبد خرید <span>{count}</span></Link>
      </div>
      {searchOpen && <form className="header-search" onSubmit={submitSearch}><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="نام محصول یا دسته‌بندی..." aria-label="جستجوی محصولات" /><button type="submit">جستجو</button></form>}
    </header>
  );
}

export function HomeHeader() { return <HeaderContent />; }
export function AboutHeader() { return <HeaderContent about />; }
export default HeaderContent;
