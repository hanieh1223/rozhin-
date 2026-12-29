<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
try {
    $conditions = ['p.is_active = 1', 'c.is_active = 1'];
    $parameters = [];
    $query = trim((string) ($_GET['q'] ?? ''));
    if (strlen($query) > 400) {
        respond(['error' => 'عبارت جست‌وجو بیش از حد طولانی است.'], 422);
    }
    if ($query !== '') {
        $conditions[] = '(p.name LIKE :name_query OR p.sku LIKE :sku_query)';
        $parameters['name_query'] = '%' . $query . '%';
        $parameters['sku_query'] = '%' . $query . '%';
    }
    $category = trim((string) ($_GET['category'] ?? ''));
    if (strlen($category) > 120) {
        respond(['error' => 'دسته‌بندی انتخاب‌شده معتبر نیست.'], 422);
    }
    if ($category !== '') {
        $conditions[] = 'c.slug = :category_slug';
        $parameters['category_slug'] = $category;
    }
    $sort = (string) ($_GET['sort'] ?? 'newest');
    switch ($sort) {
        case 'price_asc':
            $orderBy = 'p.price_irr ASC, p.id DESC';
            break;
        case 'price_desc':
            $orderBy = 'p.price_irr DESC, p.id DESC';
            break;
        case 'featured':
            $orderBy = 'p.is_featured DESC, p.created_at DESC, p.id DESC';
            break;
        default:
            $orderBy = 'p.created_at DESC, p.id DESC';
            break;
    }
    $sql = 'SELECT p.id, p.sku, p.slug, p.name, p.description, p.price_irr,
                   p.weight_gram, p.karat, p.labor_fee_irr, p.image_path,
                   COALESCE((SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
                             ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC LIMIT 1), p.image_path) AS primary_image,
                   p.is_featured, (p.stock_quantity > 0) AS is_available,
                   c.slug AS category_slug, c.name AS category_name
            FROM products p INNER JOIN categories c ON c.id = p.category_id
            WHERE ' . implode(' AND ', $conditions) . ' ORDER BY ' . $orderBy;
    $statement = database()->prepare($sql);
    $statement->execute($parameters);
    respond(['data' => $statement->fetchAll()]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'Unable to load products right now.'], 500);
}
