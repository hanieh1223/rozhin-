<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

try {
    database()->query('SELECT 1');
    respond(['status' => 'ok', 'database' => 'connected']);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['status' => 'error', 'message' => 'Service is not ready.'], 503);
}
