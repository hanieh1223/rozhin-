const API_BASE_URL=(import.meta.env.VITE_API_BASE_URL||'').trim().replace(/\/$/,'');
const fallbackCategories=[{id:'service',slug:'service',name:'سرویس'},{id:'half-set',slug:'half-set',name:'نیم ست'},{id:'bracelet',slug:'bracelet',name:'دستبند'},{id:'ring-band',slug:'ring-band',name:'حلقه'},{id:'ring',slug:'ring',name:'انگشتر'}];
export async function getCategories(signal){
 if(!API_BASE_URL){if(import.meta.env.DEV)return fallbackCategories;throw new Error('آدرس API در محیط انتشار تنظیم نشده است.');}
 const response=await fetch(`${API_BASE_URL}/api/categories.php`,{headers:{Accept:'application/json'},signal});
 const payload=await response.json().catch(()=>null);
 if(!response.ok||!Array.isArray(payload?.data))throw new Error(payload?.error||'دریافت دسته‌بندی‌ها ناموفق بود.');
 return payload.data;
}
