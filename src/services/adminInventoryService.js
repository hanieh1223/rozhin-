const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

export async function getAdminInventoryMovements() {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  const response = await fetch(`${API_BASE_URL}/api/admin/inventory.php`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error || 'دریافت گردش موجودی ناموفق بود.');
  }
  if (!Array.isArray(payload?.data)) {
    throw new Error('ساختار پاسخ گردش موجودی معتبر نیست.');
  }
  return payload.data;
}
