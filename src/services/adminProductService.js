const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

async function request(path, { method = 'GET', csrfToken, body } = {}) {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  const isForm = body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}/api/admin/${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error || 'ارتباط با سرور ناموفق بود.');
  return payload;
}

export async function getAdminProducts() {
  const payload = await request('products.php');
  if (!Array.isArray(payload?.data)) throw new Error('ساختار پاسخ محصولات معتبر نیست.');
  return payload.data;
}

export function saveAdminProduct(product, csrfToken) {
  return request('products.php', { method: 'POST', csrfToken, body: product });
}

export function archiveAdminProduct(id, csrfToken) {
  return request('products.php', { method: 'POST', csrfToken, body: { action: 'delete', id } });
}

export function uploadAdminProductImage(productId, file, csrfToken) {
  const body = new FormData();
  body.append('product_id', String(productId));
  body.append('image', file);
  return request('product-image.php', { method: 'POST', csrfToken, body });
}
