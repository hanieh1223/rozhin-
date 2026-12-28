ALTER TABLE products
    ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active;

CREATE INDEX idx_products_featured_active
    ON products (is_featured, is_active, created_at);
