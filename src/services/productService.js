import {allProducts,featuredProducts} from '../data/storeData.js';
import {formatPrice} from '../utils/price.js';
const API_BASE_URL=(import.meta.env.VITE_API_BASE_URL||'').trim().replace(/\/$/,'');
const FEATURED_IDS=new Set(featuredProducts.map(product=>product.id));
const DEMO_PRODUCTS=allProducts.map(product=>({...product,sku:product.id,available:true,isFeatured:FEATURED_IDS.has(product.id),weightGram:null,karat:null,laborFeeRial:null,description:''}));
const CATEGORY_NAMES={service:'سرویس','half-set':'نیم ست',bracelet:'دستبند','ring-band':'حلقه',ring:'انگشتر'};
function toToman(rialValue){const rial=Number(rialValue);if(!Number.isFinite(rial)||rial<0)return 0;return Math.round(rial/10)}
function normalizeProduct(raw){
 const priceToman=toToman(raw.price_irr),imagePath=raw.primary_image||raw.image_path||'';
 const isAbsolute=imagePath.startsWith('http://')||imagePath.startsWith('https://');
 const image=!imagePath?'/img/mahsoljpg.jpg':isAbsolute?imagePath:imagePath.startsWith('/img/')?imagePath:new URL(imagePath.startsWith('/')?imagePath.slice(1):imagePath,`${API_BASE_URL}/`).toString();
 return {id:String(raw.slug||raw.sku||raw.id),databaseId:raw.id,sku:raw.sku||'',name:raw.name||'محصول بدون نام',description:raw.description||'',price:formatPrice(priceToman),numericPrice:priceToman,image,category:raw.category_name||'سایر',categorySlug:raw.category_slug||'',weightGram:raw.weight_gram===null?null:Number(raw.weight_gram),karat:raw.karat===null?null:Number(raw.karat),laborFeeRial:raw.labor_fee_irr===null?null:Number(raw.labor_fee_irr),available:Boolean(Number(raw.is_available)),isFeatured:Boolean(Number(raw.is_featured))};
}
async function requestProducts(params={},signal){
 const url=new URL(`${API_BASE_URL}/api/products.php`,window.location.origin);
 Object.entries(params).forEach(([key,value])=>{if(value!==undefined&&value!==null&&value!=='')url.searchParams.set(key,value)});
 const response=await fetch(url.toString(),{method:'GET',headers:{Accept:'application/json'},signal,credentials:'same-origin'});
 const payload=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(payload?.error||'دریافت محصولات با خطا روبه‌رو شد.');
 if(!Array.isArray(payload?.data))throw new Error('ساختار پاسخ سرور معتبر نیست.');
 return payload.data.map(normalizeProduct);
}
export async function getProducts({query='',sort='newest',category=''}={},signal){
 if(!API_BASE_URL){
  if(!import.meta.env.DEV)throw new Error('آدرس API در محیط انتشار تنظیم نشده است.');
  const normalizedQuery=query.trim().toLocaleLowerCase('fa');
  let filtered=DEMO_PRODUCTS.filter(product=>(!normalizedQuery||`${product.name} ${product.category} ${product.id}`.toLocaleLowerCase('fa').includes(normalizedQuery))&&(!category||product.category===(CATEGORY_NAMES[category]||category)));
  if(sort==='price_asc')filtered.sort((a,b)=>a.numericPrice-b.numericPrice);
  if(sort==='price_desc')filtered.sort((a,b)=>b.numericPrice-a.numericPrice);
  if(sort==='featured')filtered.sort((a,b)=>Number(b.isFeatured)-Number(a.isFeatured));
  return filtered;
 }
 return requestProducts({q:query,sort,category},signal);
}
export function isProductApiConfigured(){return Boolean(API_BASE_URL)}

export function getProductImageUrl(imagePath) {
  const path = String(imagePath || '').trim();
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/img/')) return path;
  if (!API_BASE_URL) return path.startsWith('/') ? path : `/${path}`;
  return new URL(path.replace(/^\/+/, ''), `${API_BASE_URL}/`).toString();
}
