INSERT INTO store_settings (setting_key, setting_value, description) VALUES
('gold_rate_18k_irr_per_gram', '75000000', 'نرخ آزمایشی هر گرم طلای ۱۸ عیار به ریال؛ مخصوص پروژه دانشگاهی'),
('default_profit_percent', '7', 'درصد سود پیش‌فرض در فرمول آموزشی'),
('default_tax_percent', '10', 'درصد مالیات نمایشی در فرمول آموزشی'),
('price_rounding_irr', '1000', 'گرد کردن قیمت نهایی به نزدیک‌ترین مضرب ریال'),
('pricing_formula_version', 'educational-v1', 'نسخه فرمول محاسبه آموزشی'),
('commerce_demo_mode', '1', 'فعال بودن شبیه‌سازی پرداخت و نرخ آزمایشی'),
('gold_rate_source_label', 'نرخ آزمایشی پروژه دانشگاهی', 'برچسب نرخ آزمایشی در رابط فروشگاه')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), description = VALUES(description);

INSERT INTO shipping_methods
(code, name, description, fee_irr, free_shipping_threshold_irr, min_delivery_days, max_delivery_days, is_active, sort_order)
VALUES
('standard-post', 'ارسال پستی', 'ارسال عادی با کد رهگیری نمایشی', 1200000, 500000000, 3, 6, 1, 1),
('insured-courier', 'ارسال بیمه‌شده', 'ارسال سریع‌تر و بیمه‌شده؛ اطلاعات رهگیری در پنل ثبت می‌شود', 2500000, NULL, 1, 3, 1, 2)
ON DUPLICATE KEY UPDATE
 name=VALUES(name), description=VALUES(description), fee_irr=VALUES(fee_irr),
 free_shipping_threshold_irr=VALUES(free_shipping_threshold_irr),
 min_delivery_days=VALUES(min_delivery_days), max_delivery_days=VALUES(max_delivery_days),
 is_active=VALUES(is_active), sort_order=VALUES(sort_order);
