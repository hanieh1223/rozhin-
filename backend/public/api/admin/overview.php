<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireAdmin();
$db = database();

try {
    $stats = [
        'active_products' => (int) $db->query("SELECT COUNT(*) FROM products WHERE is_active = 1 AND status = 'active'")->fetchColumn(),
        'customers' => (int) $db->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")->fetchColumn(),
        'total_orders' => (int) $db->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'awaiting_payment' => (int) $db->query("SELECT COUNT(*) FROM orders WHERE status = 'awaiting_payment'")->fetchColumn(),
        'today_orders' => (int) $db->query('SELECT COUNT(*) FROM orders WHERE created_at >= CURDATE()')->fetchColumn(),
        'paid_orders' => (int) $db->query("SELECT COUNT(DISTINCT order_id) FROM payments WHERE status = 'successful'")->fetchColumn(),
        'paid_revenue_irr' => (int) $db->query("SELECT COALESCE(SUM(amount_irr), 0) FROM payments WHERE status = 'successful'")->fetchColumn(),
    ];
    respond(['data' => $stats]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'دریافت آمار داشبورد ناموفق بود.'], 500);
}
