-- Fictional catalog records for a repeatable university demonstration.
-- Prices below are generated with educational-v1 using the seeded demo settings.
INSERT INTO products
(category_id, sku, slug, name, description, price_irr, weight_gram, karat,
 gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
 stock_quantity, status, is_active, is_featured)
SELECT c.id, 'RZ-DEMO-001', 'demo-classic-ring', 'انگشتر طلای کلاسیک',
 'نمونه آموزشی؛ وزن ۰٫۹ گرم، عیار ۱۸ و قیمت محاسبه‌شده با نرخ آزمایشی پروژه.',
 74110000, 0.900, 18, NULL, 1200000, NULL, NULL, 8, 'active', 1, 1
FROM categories c WHERE c.slug='ring'
ON DUPLICATE KEY UPDATE sku=VALUES(sku);

INSERT INTO products
(category_id, sku, slug, name, description, price_irr, weight_gram, karat,
 gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
 stock_quantity, status, is_active, is_featured)
SELECT c.id, 'RZ-DEMO-002', 'demo-gold-bracelet', 'دستبند ظریف طلا',
 'نمونه آموزشی؛ وزن ۱٫۸ گرم، عیار ۱۸ و قیمت محاسبه‌شده با نرخ آزمایشی پروژه.',
 149161000, 1.800, 18, NULL, 3200000, NULL, NULL, 5, 'active', 1, 1
FROM categories c WHERE c.slug='bracelet'
ON DUPLICATE KEY UPDATE sku=VALUES(sku);

INSERT INTO products
(category_id, sku, slug, name, description, price_irr, weight_gram, karat,
 gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
 stock_quantity, status, is_active, is_featured)
SELECT c.id, 'RZ-DEMO-003', 'demo-half-set', 'نیم‌ست مینیمال',
 'نمونه آموزشی؛ وزن ۲٫۴ گرم، عیار ۱۸ و قیمت محاسبه‌شده با نرخ آزمایشی پروژه.',
 199156000, 2.400, 18, NULL, 4500000, NULL, NULL, 3, 'active', 1, 1
FROM categories c WHERE c.slug='half-set'
ON DUPLICATE KEY UPDATE sku=VALUES(sku);

INSERT INTO products
(category_id, sku, slug, name, description, price_irr, weight_gram, karat,
 gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
 stock_quantity, status, is_active, is_featured)
SELECT c.id, 'RZ-DEMO-004', 'demo-gold-necklace', 'سرویس طلای ساده',
 'نمونه آموزشی؛ وزن ۳٫۶ گرم، عیار ۱۸ و قیمت محاسبه‌شده با نرخ آزمایشی پروژه.',
 298440000, 3.600, 18, NULL, 6500000, NULL, NULL, 2, 'active', 1, 0
FROM categories c WHERE c.slug='service'
ON DUPLICATE KEY UPDATE sku=VALUES(sku);

INSERT INTO products
(category_id, sku, slug, name, description, price_irr, weight_gram, karat,
 gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
 stock_quantity, status, is_active, is_featured)
SELECT c.id, 'RZ-DEMO-005', 'demo-gold-band', 'حلقه طلای ظریف',
 'نمونه آموزشی؛ وزن ۱٫۱ گرم، عیار ۱۸ و قیمت محاسبه‌شده با نرخ آزمایشی پروژه.',
 90618000, 1.100, 18, NULL, 1500000, NULL, NULL, 6, 'active', 1, 0
FROM categories c WHERE c.slug='ring-band'
ON DUPLICATE KEY UPDATE sku=VALUES(sku);

UPDATE products
SET image_path = CASE sku
    WHEN 'RZ-DEMO-001' THEN '/img/halghe.jpg'
    WHEN 'RZ-DEMO-002' THEN '/img/dastband.jpg'
    WHEN 'RZ-DEMO-003' THEN '/img/nimset.jpg'
    WHEN 'RZ-DEMO-004' THEN '/img/cervis.jpg'
    WHEN 'RZ-DEMO-005' THEN '/img/angoshtar.jpg'
    ELSE image_path
END
WHERE sku IN ('RZ-DEMO-001','RZ-DEMO-002','RZ-DEMO-003','RZ-DEMO-004','RZ-DEMO-005');

INSERT INTO inventory_movements
(product_id, movement_type, quantity_change, description, reference_type, reference_id)
SELECT p.id, 'in', p.stock_quantity, 'موجودی اولیه داده‌های نمونه دانشگاهی',
       'demo_seed', p.id
FROM products p
WHERE p.sku LIKE 'RZ-DEMO-%'
  AND NOT EXISTS (
    SELECT 1 FROM inventory_movements im
    WHERE im.reference_type='demo_seed' AND im.reference_id=p.id
  );
