-- University-demo commerce configuration, pricing snapshots and simulated checkout.
CREATE TABLE IF NOT EXISTS store_settings (
 setting_key VARCHAR(100) NOT NULL,
 setting_value VARCHAR(255) NOT NULL,
 description VARCHAR(500) NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shipping_methods (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 code VARCHAR(60) NOT NULL,
 name VARCHAR(160) NOT NULL,
 description VARCHAR(500) NULL,
 fee_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 free_shipping_threshold_irr BIGINT UNSIGNED NULL,
 min_delivery_days TINYINT UNSIGNED NOT NULL DEFAULT 2,
 max_delivery_days TINYINT UNSIGNED NOT NULL DEFAULT 5,
 is_active TINYINT(1) NOT NULL DEFAULT 1,
 sort_order INT NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (id),
 UNIQUE KEY uq_shipping_methods_code (code),
 KEY idx_shipping_methods_active_sort (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE orders
 ADD COLUMN shipping_method_id BIGINT UNSIGNED NULL AFTER address_id,
 ADD COLUMN shipping_method_name VARCHAR(160) NULL AFTER shipping_method_id,
 ADD COLUMN shipping_tracking_code VARCHAR(100) NULL AFTER shipping_method_name,
 ADD COLUMN shipped_at DATETIME NULL AFTER shipping_tracking_code,
 ADD COLUMN delivered_at DATETIME NULL AFTER shipped_at,
 ADD KEY idx_orders_shipping_method (shipping_method_id);

ALTER TABLE orders
 ADD CONSTRAINT fk_orders_shipping_method
 FOREIGN KEY (shipping_method_id) REFERENCES shipping_methods(id)
 ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE order_items
 ADD COLUMN metal_value_irr BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER total_price_irr,
 ADD COLUMN labor_fee_irr BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER metal_value_irr,
 ADD COLUMN profit_irr BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER labor_fee_irr,
 ADD COLUMN tax_irr BIGINT UNSIGNED NOT NULL DEFAULT 0 AFTER profit_irr,
 ADD COLUMN pricing_snapshot JSON NULL AFTER tax_irr;

ALTER TABLE payments
 ADD COLUMN idempotency_key VARCHAR(100) NULL AFTER transaction_id,
 ADD UNIQUE KEY uq_payments_idempotency_key (idempotency_key);
