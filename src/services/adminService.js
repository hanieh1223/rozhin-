const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

function endpoint(path) {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  return `${API_BASE_URL}/api/admin/${path}`;
}

async function request(path, options = {}) {
  const response = await fetch(endpoint(path), {
    ...options,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.csrfToken ? { 'X-CSRF-Token': options.csrfToken } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error || 'ارتباط با سرور ناموفق بود.');
  return payload;
}

export function getAdminSession() {
  return request('session.php');
}

export function loginAdmin(identifier, password, csrfToken) {
  return request('login.php', {
    method: 'POST',
    csrfToken,
    body: JSON.stringify({ identifier, password }),
  });
}

export function logoutAdmin(csrfToken) {
  return request('logout.php', { method: 'POST', csrfToken });
}

export function getAdminOverview() {
  return request('overview.php');
}
