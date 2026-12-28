<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

function startAdminSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_name('ROZHIN_ADMIN_SESSION');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_start();

    $now = time();
    if (isset($_SESSION['admin_last_activity']) && ($now - (int) $_SESSION['admin_last_activity']) > 1800) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    if (isset($_SESSION['admin_created_at']) && ($now - (int) $_SESSION['admin_created_at']) > 28800) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['admin_last_activity'] = $now;
}

function adminCsrfToken(): string
{
    startAdminSession();
    if (empty($_SESSION['admin_csrf'])) {
        $_SESSION['admin_csrf'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['admin_csrf'];
}

function requireAdminCsrf(): void
{
    startAdminSession();
    $provided = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $expected = (string) ($_SESSION['admin_csrf'] ?? '');
    if ($provided === '' || $expected === '' || !hash_equals($expected, $provided)) {
        respond(['error' => 'درخواست معتبر نیست. صفحه را تازه‌سازی کنید.'], 419);
    }
}

function currentAdmin(): ?array
{
    startAdminSession();
    if (empty($_SESSION['admin_id'])) {
        return null;
    }

    $statement = database()->prepare(
        "SELECT id, full_name, phone FROM users
         WHERE id = :id AND role = 'admin' AND is_active = 1 LIMIT 1"
    );
    $statement->execute(['id' => (int) $_SESSION['admin_id']]);
    $admin = $statement->fetch();
    if (!$admin) {
        $_SESSION = [];
        session_regenerate_id(true);
        return null;
    }

    return [
        'id' => (int) $admin['id'],
        'name' => (string) $admin['full_name'],
        'phone' => (string) $admin['phone'],
    ];
}

function requireAdmin(): array
{
    $admin = currentAdmin();
    if ($admin === null) {
        respond(['error' => 'برای دسترسی به این بخش وارد شوید.'], 401);
    }
    return $admin;
}
