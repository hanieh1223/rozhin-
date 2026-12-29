export function parsePrice(value){
 const normalized=String(value??'').replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
 const digits=normalized.replace(/[^0-9]/g,'');
 return digits?Number(digits):0;
}
export function formatPrice(value){
 return new Intl.NumberFormat('fa-IR').format(Math.max(0,Number(value)||0));
}
