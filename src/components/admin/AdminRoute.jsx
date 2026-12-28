import React, { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import Button from '../ui/Button.jsx';
import { getAdminSession } from '../../services/adminService.js';

export default function AdminRoute() {
  const location = useLocation();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    getAdminSession()
      .then((session) => {
        if (active) setStatus(session.authenticated ? 'allowed' : 'unauthenticated');
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || 'بررسی دسترسی مدیر ناموفق بود.');
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [retryKey]);

  if (status === 'loading') {
    return (
      <main className="admin-loading" dir="rtl" role="status">
        در حال بررسی دسترسی مدیر...
      </main>
    );
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location }}/>;
  }

  if (status === 'error') {
    return (
      <main className="admin-loading" dir="rtl">
        <p role="alert">{error}</p>
        <Button type="button" onClick={() => {
          setError('');
          setStatus('loading');
          setRetryKey((current) => current + 1);
        }}>
          تلاش دوباره
        </Button>
        <p><Link to="/admin/login">رفتن به صفحه ورود مدیر</Link></p>
      </main>
    );
  }

  return <Outlet/>;
}
