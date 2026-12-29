const BASE=(import.meta.env.VITE_API_BASE_URL||'').trim().replace(/\/$/,'');
async function request(path,{method='GET',csrfToken,body}={}){if(!BASE)throw new Error('آدرس API تنظیم نشده است.');const response=await fetch(`${BASE}/api/customer/${path}`,{method,credentials:'include',headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...(csrfToken?{'X-CSRF-Token':csrfToken}:{})},...(body?{body:JSON.stringify(body)}:{})});const payload=await response.json().catch(()=>null);if(!response.ok)throw new Error(payload?.error||'ارتباط با سرور ناموفق بود.');return payload;}
export const getCustomerSession=()=>request('session.php');
export const registerCustomer=(data,csrf)=>request('register.php',{method:'POST',csrfToken:csrf,body:data});
export const loginCustomer=(data,csrf)=>request('login.php',{method:'POST',csrfToken:csrf,body:data});
export const logoutCustomer=csrf=>request('logout.php',{method:'POST',csrfToken:csrf});
export const createCustomerOrder=(data,csrf)=>request('orders.php',{method:'POST',csrfToken:csrf,body:data});
export const getCustomerOrders=()=>request('orders.php');

export const getCustomerPayment = orderId => request(`payment.php?order_id=${encodeURIComponent(orderId)}`);
export const simulateCustomerPayment = (data, csrf) => request('payment.php', {
  method: 'POST',
  csrfToken: csrf,
  body: data,
});
