<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireAdmin();

try {
    $statement = database()->query(
        "SELECT im.id, im.product_id, im.movement_type, im.quantity_change,
                im.description, im.reference_type, im.reference_id, im.created_at,
                p.name AS product_name, p.sku
         FROM inventory_movements im
         INNER JOIN products p ON p.id = im.product_id
         ORDER BY im.id DESC
         LIMIT 200"
    );
    respond(['data' => $statement->fetchAll()]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'دریافت گردش موجودی ناموفق بود.'], 500);
}
