export const categories = [
  { id: 'all', title: 'همه محصولات' },
  { id: 'rings', title: 'انگشتر' },
  { id: 'sets', title: 'سرویس و نیم‌ست' },
  { id: 'bracelets', title: 'دستبند' },
  { id: 'necklaces', title: 'گردنبند' },
];

export const products = [
  { id: 'ring-1850', title: 'انگشتر جواهر کد ۱۸۵۰', category: 'rings', categoryTitle: 'انگشتر', image: '/img/mahsoljpg.jpg', price: 46850000, description: 'طراحی ظریف و چشم‌نواز با جلوه‌ای ماندگار؛ مناسب استفاده روزمره و هدیه.' },
  { id: 'ring-180', title: 'انگشتر جواهر کد ۱۸۰', category: 'rings', categoryTitle: 'انگشتر', image: '/img/mahsol1.jpg', price: 4750000, description: 'انگشتری با طراحی کلاسیک و فرم ساده که به‌راحتی با استایل‌های مختلف هماهنگ می‌شود.' },
  { id: 'ring-181', title: 'انگشتر جواهر کد ۱۸۱', category: 'rings', categoryTitle: 'انگشتر', image: '/img/mahsol2.jpg', price: 4750000, description: 'مدلی ظریف از مجموعه روژین با تمرکز بر جزئیات و پرداخت تمیز.' },
  { id: 'set-01', title: 'سرویس جواهر روژین', category: 'sets', categoryTitle: 'سرویس و نیم‌ست', image: '/img/mahsol1_box3.jpg', price: 0, description: 'برای دریافت مشخصات و قیمت روز این محصول با مجموعه روژین تماس بگیرید.' },
  { id: 'set-02', title: 'نیم‌ست جواهر روژین', category: 'sets', categoryTitle: 'سرویس و نیم‌ست', image: '/img/mahsol2_box3.jpg', price: 0, description: 'برای دریافت مشخصات و قیمت روز این محصول با مجموعه روژین تماس بگیرید.' },
  { id: 'bracelet-01', title: 'دستبند جواهر روژین', category: 'bracelets', categoryTitle: 'دستبند', image: '/img/mahsol3_box3.jpg', price: 0, description: 'برای دریافت مشخصات و قیمت روز این محصول با مجموعه روژین تماس بگیرید.' },
  { id: 'necklace-01', title: 'گردنبند جواهر روژین', category: 'necklaces', categoryTitle: 'گردنبند', image: '/img/mahsol4_box3.jpg', price: 0, description: 'برای دریافت مشخصات و قیمت روز این محصول با مجموعه روژین تماس بگیرید.' },
  { id: 'ring-182', title: 'انگشتر جواهر مجموعه روژین', category: 'rings', categoryTitle: 'انگشتر', image: '/img/mahsol1_box3.jpg', price: 0, description: 'برای دریافت مشخصات و قیمت روز این محصول با مجموعه روژین تماس بگیرید.' },
];

export const formatPrice = price => price > 0 ? new Intl.NumberFormat('fa-IR').format(price) + ' تومان' : 'استعلام قیمت';
