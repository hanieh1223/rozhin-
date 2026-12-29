const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
async function request({ method = 'GET', csrfToken, body } = {}) {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  const response = await fetch(`${API_BASE_URL}/api/admin/categories.php`, {
    method, credentials: 'include',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error || 'ارتباط با سرور ناموفق بود.');
  return payload;
}
export async function getAdminCategories() {
  const payload = await request();
  if (!Array.isArray(payload?.data)) throw new Error('ساختار پاسخ دسته‌بندی‌ها معتبر نیست.');
  return payload.data;
}
export function saveAdminCategory(category, csrfToken) {
  return request({ method: 'POST', csrfToken, body: category });
}
export function archiveAdminCategory(id, csrfToken) {
  return request({ method: 'POST', csrfToken, body: { action: 'archive', id } });
}
