SET NAMES utf8mb4;

CREATE TABLE categories (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(120) NOT NULL,
    name VARCHAR(160) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_legacy_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO categories (id, slug, name, is_active)
VALUES (1, 'legacy', 'دسته قدیمی', 1);

CREATE TABLE products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_id BIGINT UNSIGNED NOT NULL,
    sku VARCHAR(100) NOT NULL,
    slug VARCHAR(180) NOT NULL,
    name VARCHAR(220) NOT NULL,
    description TEXT NULL,
    price_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    weight_gram DECIMAL(10,3) NULL,
    karat DECIMAL(5,2) NULL,
    labor_fee_irr BIGINT UNSIGNED NULL,
    image_path VARCHAR(500) NULL,
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_legacy_products_sku (sku),
    UNIQUE KEY uq_legacy_products_slug (slug),
    CONSTRAINT fk_legacy_product_category FOREIGN KEY (category_id)
        REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO products
    (id, category_id, sku, slug, name, price_irr, stock_quantity, is_active)
VALUES
    (1, 1, 'LEG-001', 'legacy-ring', 'محصول قدیمی', 12500000, 3, 1);


-- Original commerce tables before the university-demo shipping/pricing/payment extensions.
CREATE TABLE orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    address_id BIGINT UNSIGNED NULL,
    order_number VARCHAR(40) NOT NULL,
    receiver_name VARCHAR(180) NOT NULL,
    receiver_phone VARCHAR(30) NOT NULL,
    shipping_address TEXT NOT NULL,
    postal_code VARCHAR(20) NULL,
    subtotal_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    shipping_cost_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    discount_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    tax_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    total_amount_irr BIGINT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('pending','awaiting_payment','paid','processing','shipped','completed','cancelled','refunded') NOT NULL DEFAULT 'pending',
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_legacy_orders_number (order_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NULL,
    product_name VARCHAR(220) NOT NULL,
    sku VARCHAR(100) NULL,
    gold_weight_gram DECIMAL(10,3) NULL,
    gold_purity DECIMAL(5,2) NULL,
    quantity INT UNSIGNED NOT NULL DEFAULT 1,
    unit_price_irr BIGINT UNSIGNED NOT NULL,
    total_price_irr BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (id),
    KEY idx_legacy_order_items_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    payment_method VARCHAR(60) NOT NULL,
    gateway_name VARCHAR(80) NULL,
    transaction_id VARCHAR(190) NULL,
    amount_irr BIGINT UNSIGNED NOT NULL,
    status ENUM('pending','successful','failed','refunded') NOT NULL DEFAULT 'pending',
    gateway_response JSON NULL,
    paid_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_legacy_payments_order (order_id),
    KEY idx_legacy_payments_transaction (transaction_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
