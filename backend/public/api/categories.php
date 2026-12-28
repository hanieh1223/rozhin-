<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
try {
    $statement = database()->query('SELECT id, parent_id, slug, name, description, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC');
    respond(['data' => $statement->fetchAll()]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'Unable to load categories right now.'], 500);
}
