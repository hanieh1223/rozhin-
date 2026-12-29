const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

async function request(path, { method = 'GET', csrfToken, body } = {}) {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  const response = await fetch(`${API_BASE_URL}/api/admin/${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error || 'درخواست ناموفق بود.');
  return payload;
}

export const getCommerceSettings = () => request('commerce-settings.php');
export const saveCommerceSettings = (data, csrf) =>
  request('commerce-settings.php', { method: 'POST', csrfToken: csrf, body: data });
export const getAdminShippingMethods = () => request('shipping-methods.php');
export const saveAdminShippingMethod = (data, csrf) =>
  request('shipping-methods.php', { method: 'POST', csrfToken: csrf, body: data });
export const archiveAdminShippingMethod = (id, csrf) =>
  request('shipping-methods.php', { method: 'POST', csrfToken: csrf, body: { action: 'archive', id } });
