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

async function optimizeProductImage(file) {
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type) || typeof window.createImageBitmap !== 'function') return file;

  let bitmap;
  try {
    bitmap = await window.createImageBitmap(file);
    const maxDimension = 1600;
    if (bitmap.width <= maxDimension && bitmap.height <= maxDimension && file.size <= 500 * 1024) return file;

    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'rozhin-product';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp', lastModified: Date.now() });
  } catch {
    return file;
  } finally {
    bitmap?.close?.();
  }
}

export async function uploadAdminProductImage(productId, file, csrfToken) {
  const optimizedFile = await optimizeProductImage(file);
  const body = new FormData();
  body.append('product_id', String(productId));
  body.append('image', optimizedFile);
  return request('product-image.php', { method: 'POST', csrfToken, body });
}
