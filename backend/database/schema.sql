-- ROZHIN full store schema
-- MySQL 5.7+ / MariaDB compatible. UTF-8 Persian support.
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
CREATE TABLE IF NOT EXISTS categories (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, parent_id BIGINT UNSIGNED NULL,
 slug VARCHAR(120) NOT NULL, name VARCHAR(160) NOT NULL, description TEXT NULL,
 is_active TINYINT(1) NOT NULL DEFAULT 1, sort_order INT NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_categories_slug(slug), KEY idx_categories_parent(parent_id),
 KEY idx_categories_active_sort(is_active,sort_order),
 CONSTRAINT fk_categories_parent FOREIGN KEY(parent_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS products (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, category_id BIGINT UNSIGNED NOT NULL,
 sku VARCHAR(100) NOT NULL, slug VARCHAR(180) NOT NULL, name VARCHAR(220) NOT NULL, description TEXT NULL,
 price_irr BIGINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Stored in rial; 10 rial = 1 toman',
 weight_gram DECIMAL(10,3) NULL, karat DECIMAL(5,2) NULL, gold_rate_irr_per_gram BIGINT UNSIGNED NULL,
 labor_fee_irr BIGINT UNSIGNED NULL, profit_percent DECIMAL(7,3) NULL, tax_percent DECIMAL(7,3) NULL,
 image_path VARCHAR(500) NULL COMMENT 'Legacy main image path retained for current React compatibility',
 stock_quantity INT UNSIGNED NOT NULL DEFAULT 0, status ENUM('draft','active','archived') NOT NULL DEFAULT 'draft',
 is_active TINYINT(1) NOT NULL DEFAULT 0, is_featured TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_products_sku(sku), UNIQUE KEY uq_products_slug(slug),
 KEY idx_products_category_active(category_id,is_active), KEY idx_products_price(price_irr),
 KEY idx_products_featured_active(is_featured,is_active,created_at),
 CONSTRAINT fk_products_category FOREIGN KEY(category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS product_images (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, product_id BIGINT UNSIGNED NOT NULL, image_url VARCHAR(500) NOT NULL,
 alt_text VARCHAR(255) NULL, is_main TINYINT(1) NOT NULL DEFAULT 0, sort_order INT NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(id), KEY idx_product_images_product_sort(product_id,sort_order),
 CONSTRAINT fk_product_images_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS product_specs (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, product_id BIGINT UNSIGNED NOT NULL, spec_key VARCHAR(120) NOT NULL,
 spec_value TEXT NOT NULL, PRIMARY KEY(id), UNIQUE KEY uq_product_spec(product_id,spec_key),
 CONSTRAINT fk_product_specs_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS auth_login_attempts (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
 identity_hash CHAR(64) NOT NULL,
 ip_hash CHAR(64) NOT NULL,
 attempted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(id),
 KEY idx_auth_attempts_identity_ip_time(identity_hash, ip_hash, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, full_name VARCHAR(180) NOT NULL, email VARCHAR(190) NULL,
 phone VARCHAR(30) NOT NULL, password_hash VARCHAR(255) NOT NULL, role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
 is_active TINYINT(1) NOT NULL DEFAULT 1, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_users_email(email), UNIQUE KEY uq_users_phone(phone), KEY idx_users_role_active(role,is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS addresses (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, user_id BIGINT UNSIGNED NOT NULL, receiver_name VARCHAR(180) NOT NULL,
 receiver_phone VARCHAR(30) NOT NULL, province VARCHAR(120) NOT NULL, city VARCHAR(120) NOT NULL,
 postal_code VARCHAR(20) NOT NULL, full_address TEXT NOT NULL, is_default TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), KEY idx_addresses_user(user_id),
 CONSTRAINT fk_addresses_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS favorites (
 user_id BIGINT UNSIGNED NOT NULL, product_id BIGINT UNSIGNED NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id,product_id),
 CONSTRAINT fk_favorites_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
 CONSTRAINT fk_favorites_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS reviews (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, user_id BIGINT UNSIGNED NOT NULL, product_id BIGINT UNSIGNED NOT NULL,
 rating TINYINT UNSIGNED NOT NULL, comment TEXT NULL, status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(id), UNIQUE KEY uq_review_user_product(user_id,product_id),
 KEY idx_reviews_product_status(product_id,status),
 CONSTRAINT fk_reviews_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
 CONSTRAINT fk_reviews_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS carts (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, user_id BIGINT UNSIGNED NOT NULL,
 status ENUM('active','converted','abandoned') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), KEY idx_carts_user_status(user_id,status),
 CONSTRAINT fk_carts_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS cart_items (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, cart_id BIGINT UNSIGNED NOT NULL, product_id BIGINT UNSIGNED NOT NULL,
 quantity INT UNSIGNED NOT NULL DEFAULT 1, unit_price_irr BIGINT UNSIGNED NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_cart_product(cart_id,product_id),
 CONSTRAINT fk_cart_items_cart FOREIGN KEY(cart_id) REFERENCES carts(id) ON UPDATE CASCADE ON DELETE CASCADE,
 CONSTRAINT fk_cart_items_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS store_settings (
 setting_key VARCHAR(100) NOT NULL, setting_value VARCHAR(255) NOT NULL, description VARCHAR(500) NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS shipping_methods (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, code VARCHAR(60) NOT NULL, name VARCHAR(160) NOT NULL,
 description VARCHAR(500) NULL, fee_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 free_shipping_threshold_irr BIGINT UNSIGNED NULL, min_delivery_days TINYINT UNSIGNED NOT NULL DEFAULT 2,
 max_delivery_days TINYINT UNSIGNED NOT NULL DEFAULT 5, is_active TINYINT(1) NOT NULL DEFAULT 1,
 sort_order INT NOT NULL DEFAULT 0, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_shipping_methods_code(code), KEY idx_shipping_methods_active_sort(is_active,sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS orders (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, user_id BIGINT UNSIGNED NOT NULL, address_id BIGINT UNSIGNED NULL,
 shipping_method_id BIGINT UNSIGNED NULL, shipping_method_name VARCHAR(160) NULL,
 shipping_tracking_code VARCHAR(100) NULL, shipped_at DATETIME NULL, delivered_at DATETIME NULL,
 order_number VARCHAR(40) NOT NULL, receiver_name VARCHAR(180) NOT NULL, receiver_phone VARCHAR(30) NOT NULL,
 shipping_address TEXT NOT NULL, postal_code VARCHAR(20) NULL, subtotal_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 shipping_cost_irr BIGINT UNSIGNED NOT NULL DEFAULT 0, discount_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 tax_irr BIGINT UNSIGNED NOT NULL DEFAULT 0, total_amount_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 status ENUM('pending','awaiting_payment','paid','processing','shipped','completed','cancelled','refunded') NOT NULL DEFAULT 'pending',
 reservation_expires_at DATETIME NULL,
 notes TEXT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_orders_number(order_number), KEY idx_orders_user_date(user_id,created_at), KEY idx_orders_status(status), KEY idx_orders_expiry_status(status,reservation_expires_at),
 CONSTRAINT fk_orders_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
 CONSTRAINT fk_orders_shipping_method FOREIGN KEY(shipping_method_id) REFERENCES shipping_methods(id) ON UPDATE CASCADE ON DELETE SET NULL,
 CONSTRAINT fk_orders_address FOREIGN KEY(address_id) REFERENCES addresses(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS order_items (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, order_id BIGINT UNSIGNED NOT NULL, product_id BIGINT UNSIGNED NULL,
 product_name VARCHAR(220) NOT NULL, sku VARCHAR(100) NULL, gold_weight_gram DECIMAL(10,3) NULL,
 gold_purity DECIMAL(5,2) NULL, quantity INT UNSIGNED NOT NULL DEFAULT 1, unit_price_irr BIGINT UNSIGNED NOT NULL,
 total_price_irr BIGINT UNSIGNED NOT NULL, metal_value_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 labor_fee_irr BIGINT UNSIGNED NOT NULL DEFAULT 0, profit_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
 tax_irr BIGINT UNSIGNED NOT NULL DEFAULT 0, pricing_snapshot JSON NULL,
 PRIMARY KEY(id), KEY idx_order_items_order(order_id),
 CONSTRAINT fk_order_items_order FOREIGN KEY(order_id) REFERENCES orders(id) ON UPDATE CASCADE ON DELETE CASCADE,
 CONSTRAINT fk_order_items_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS payments (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, order_id BIGINT UNSIGNED NOT NULL, payment_method VARCHAR(60) NOT NULL,
 gateway_name VARCHAR(80) NULL, transaction_id VARCHAR(190) NULL, idempotency_key VARCHAR(100) NULL, amount_irr BIGINT UNSIGNED NOT NULL,
 status ENUM('pending','successful','failed','refunded') NOT NULL DEFAULT 'pending', gateway_response JSON NULL,
 paid_at DATETIME NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(id),
 KEY idx_payments_order(order_id), KEY idx_payments_transaction(transaction_id), UNIQUE KEY uq_payments_idempotency_key(idempotency_key),
 CONSTRAINT fk_payments_order FOREIGN KEY(order_id) REFERENCES orders(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS inventory_movements (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, product_id BIGINT UNSIGNED NOT NULL,
 movement_type ENUM('in','out','adjustment','reservation','release') NOT NULL, quantity_change INT NOT NULL,
 description VARCHAR(500) NULL, reference_type VARCHAR(60) NULL, reference_id BIGINT UNSIGNED NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(id), KEY idx_inventory_product_date(product_id,created_at),
 KEY idx_inventory_reference(reference_type,reference_id),
 CONSTRAINT fk_inventory_product FOREIGN KEY(product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS blog_posts (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, author_id BIGINT UNSIGNED NULL, title VARCHAR(240) NOT NULL,
 slug VARCHAR(220) NOT NULL, summary TEXT NULL, content LONGTEXT NOT NULL, image_url VARCHAR(500) NULL,
 status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft', published_at DATETIME NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uq_blog_posts_slug(slug), KEY idx_blog_posts_status_date(status,published_at),
 CONSTRAINT fk_blog_posts_author FOREIGN KEY(author_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS contact_messages (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, user_id BIGINT UNSIGNED NULL, full_name VARCHAR(180) NOT NULL,
 email VARCHAR(190) NULL, phone VARCHAR(30) NULL, subject VARCHAR(220) NOT NULL, message TEXT NOT NULL,
 status ENUM('new','read','replied','closed') NOT NULL DEFAULT 'new',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(id), KEY idx_contact_status_date(status,created_at),
 CONSTRAINT fk_contact_user FOREIGN KEY(user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SET FOREIGN_KEY_CHECKS = 1;
