<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
try {
    $rows = database()->query(
        'SELECT id, code, name, description, fee_irr, free_shipping_threshold_irr,
                min_delivery_days, max_delivery_days
         FROM shipping_methods WHERE is_active = 1 ORDER BY sort_order, id'
    )->fetchAll();
    respond(['data' => $rows, 'demo' => true]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'روش‌های ارسال در دسترس نیستند.'], 500);
}
