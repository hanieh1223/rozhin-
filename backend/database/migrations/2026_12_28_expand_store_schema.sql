-- Existing Rozhin database migration (run once after a full database backup).
-- This upgrades the original categories/products tables created by the earlier schema.
ALTER TABLE categories
 ADD COLUMN parent_id BIGINT UNSIGNED NULL AFTER id,
 ADD COLUMN description TEXT NULL AFTER name,
 ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER is_active,
 ADD KEY idx_categories_parent(parent_id),
 ADD KEY idx_categories_active_sort(is_active,sort_order),
 ADD CONSTRAINT fk_categories_parent FOREIGN KEY(parent_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE products
 ADD COLUMN gold_rate_irr_per_gram BIGINT UNSIGNED NULL AFTER karat,
 ADD COLUMN profit_percent DECIMAL(7,3) NULL AFTER labor_fee_irr,
 ADD COLUMN tax_percent DECIMAL(7,3) NULL AFTER profit_percent,
 ADD COLUMN status ENUM('draft','active','archived') NOT NULL DEFAULT 'draft' AFTER stock_quantity;
UPDATE products SET status = IF(is_active=1,'active','draft');
-- After this migration, import backend/database/schema.sql.
-- Existing products and categories are preserved; CREATE TABLE IF NOT EXISTS creates the missing tables.
