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
