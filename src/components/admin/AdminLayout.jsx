import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { getAdminSession } from '../../services/adminService.js';
import './admin-layout.css';

const NAV_ITEMS = [
  { to: '/admin', label: 'نمای کلی', end: true },
  { to: '/admin/products', label: 'محصولات' },
  { to: '/admin/categories', label: 'دسته‌بندی‌ها' },
  { to: '/admin/orders', label: 'سفارش‌ها' },
  { to: '/admin/customers', label: 'مشتریان' },
  { to: '/admin/inventory', label: 'گردش موجودی' },
  { to: '/admin/commerce-settings', label: 'قیمت‌گذاری و ارسال' },
];

export default function AdminLayout() {
  const [adminName, setAdminName] = useState('مدیر فروشگاه');

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((session) => {
        if (active && session.authenticated) setAdminName(session.admin?.name || 'مدیر فروشگاه');
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className="admin-layout" dir="rtl">
      <a className="admin-skip-link" href="#admin-content">رفتن به محتوای اصلی</a>
      <aside className="admin-sidebar">
        <Link className="admin-sidebar__brand" to="/" aria-label="روژین، بازگشت به فروشگاه">
          <span className="admin-sidebar__brand-name">ROZHIN</span>
          <span className="admin-sidebar__brand-caption">پنل مدیریت فروشگاه</span>
        </Link>
        <div className="admin-sidebar__account">
          <span className="admin-sidebar__avatar" aria-hidden="true">{adminName.trim().charAt(0) || 'م'}</span>
          <span><strong>{adminName}</strong><small>مدیر سیستم</small></span>
        </div>
        <nav className="admin-sidebar__nav" aria-label="منوی اصلی مدیریت">
          <span className="admin-sidebar__section">مدیریت فروشگاه</span>
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? 'is-current' : undefined}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <Link className="admin-sidebar__store" to="/shop">مشاهده فروشگاه <span aria-hidden="true">←</span></Link>
      </aside>
      <div className="admin-layout__content" id="admin-content" tabIndex="-1">
        <Outlet />
      </div>
    </div>
  );
}
