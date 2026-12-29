<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

$admin = currentAdmin();
respond([
    'authenticated' => $admin !== null,
    'admin' => $admin,
    'csrf_token' => adminCsrfToken(),
]);
