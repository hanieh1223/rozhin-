import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AdminRoute from './components/admin/AdminRoute.jsx';
import AdminLayout from './components/admin/AdminLayout.jsx';
import { CartProvider } from './context/CartContext.jsx';

import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import LoadingPage from './pages/LoadingPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AccountOrdersPage from './pages/AccountOrdersPage.jsx';
import PaymentPage from './pages/PaymentPage.jsx';

import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminProductsPage from './pages/AdminProductsPage.jsx';
import AdminProductFormPage from './pages/AdminProductFormPage.jsx';
import AdminCategoriesPage from './pages/AdminCategoriesPage.jsx';
import AdminOrdersPage from './pages/AdminOrdersPage.jsx';
import AdminCustomersPage from './pages/AdminCustomersPage.jsx';
import AdminInventoryPage from './pages/AdminInventoryPage.jsx';
import AdminCommerceSettingsPage from './pages/AdminCommerceSettingsPage.jsx';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/about" element={<AboutPage/>}/>
      <Route path="/shop" element={<ShopPage/>}/>
      <Route path="/product/:productId" element={<ProductDetailPage/>}/>
      <Route path="/cart" element={<CartPage/>}/>
      <Route path="/checkout" element={<CheckoutPage/>}/>
      <Route path="/account" element={<AccountPage/>}/>
      <Route path="/account/orders" element={<AccountOrdersPage/>}/>
      <Route path="/payment/:orderId" element={<PaymentPage/>}/>

      <Route path="/admin/login" element={<AdminLoginPage/>}/>
      <Route element={<AdminRoute/>}>
        <Route element={<AdminLayout/>}>
          <Route path="/admin" element={<AdminDashboardPage/>}/>
          <Route path="/admin/products" element={<AdminProductsPage/>}/>
          <Route path="/admin/products/new" element={<AdminProductFormPage/>}/>
          <Route path="/admin/products/:productId/edit" element={<AdminProductFormPage/>}/>
          <Route path="/admin/categories" element={<AdminCategoriesPage/>}/>
          <Route path="/admin/orders" element={<AdminOrdersPage/>}/>
          <Route path="/admin/customers" element={<AdminCustomersPage/>}/>
          <Route path="/admin/inventory" element={<AdminInventoryPage/>}/>
          <Route path="/admin/commerce-settings" element={<AdminCommerceSettingsPage/>}/>
        </Route>
      </Route>

      <Route path="/loading" element={<LoadingPage/>}/>
      <Route path="/index.html" element={<Navigate to="/" replace/>}/>
      <Route path="/rozhin.html" element={<Navigate to="/" replace/>}/>
      <Route path="/form.html" element={<Navigate to="/about" replace/>}/>
      <Route path="/about.html" element={<Navigate to="/about" replace/>}/>
      <Route path="/lod/load.html" element={<Navigate to="/loading" replace/>}/>
      <Route path="*" element={<NotFoundPage/>}/>
    </Routes>
  );
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <ErrorBoundary><AppRoutes/></ErrorBoundary>
      </BrowserRouter>
    </CartProvider>
  );
}
