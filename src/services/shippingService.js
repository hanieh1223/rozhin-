const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

export async function getShippingMethods() {
  if (!API_BASE_URL) throw new Error('آدرس API تنظیم نشده است.');
  const response = await fetch(`${API_BASE_URL}/api/shipping-methods.php`, {
    headers: { Accept: 'application/json' },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(payload?.data)) {
    throw new Error(payload?.error || 'دریافت روش‌های ارسال ناموفق بود.');
  }
  return payload.data;
}
