<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

function startCustomerSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_name('ROZHIN_CUSTOMER_SESSION');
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
    $idleExpired = isset($_SESSION['customer_last_activity']) &&
        $now - (int) $_SESSION['customer_last_activity'] > 1800;
    $absoluteExpired = isset($_SESSION['customer_created_at']) &&
        $now - (int) $_SESSION['customer_created_at'] > 28800;

    if ($idleExpired || $absoluteExpired) {
        $_SESSION = [];
        session_regenerate_id(true);
    }

    if (empty($_SESSION['customer_created_at'])) {
        $_SESSION['customer_created_at'] = $now;
    }
    $_SESSION['customer_last_activity'] = $now;
}

function customerCsrfToken(): string
{
    startCustomerSession();
    if (empty($_SESSION['customer_csrf'])) {
        $_SESSION['customer_csrf'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['customer_csrf'];
}

function requireCustomerCsrf(): void
{
    startCustomerSession();
    $provided = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $expected = (string) ($_SESSION['customer_csrf'] ?? '');

    if (
        $provided === '' ||
        $expected === '' ||
        !hash_equals($expected, $provided)
    ) {
        respond(['error' => 'درخواست معتبر نیست؛ صفحه را تازه‌سازی کنید.'], 419);
    }
}

function currentCustomer(): ?array
{
    startCustomerSession();
    if (empty($_SESSION['customer_id'])) {
        return null;
    }

    $statement = database()->prepare(
        "SELECT id, full_name, phone, email
         FROM users
         WHERE id = :id AND role = 'customer' AND is_active = 1
         LIMIT 1"
    );
    $statement->execute(['id' => (int) $_SESSION['customer_id']]);
    $customer = $statement->fetch();

    if (!$customer) {
        $_SESSION = [];
        session_regenerate_id(true);
        return null;
    }

    return [
        'id' => (int) $customer['id'],
        'name' => (string) $customer['full_name'],
        'phone' => (string) $customer['phone'],
        'email' => (string) ($customer['email'] ?? ''),
    ];
}

function requireCustomer(): array
{
    $customer = currentCustomer();
    if ($customer === null) {
        respond(['error' => 'برای ادامه وارد حساب کاربری شوید.'], 401);
    }
    return $customer;
}

function establishCustomerSession(array $user): void
{
    startCustomerSession();
    session_regenerate_id(true);

    $_SESSION['customer_id'] = (int) $user['id'];
    $_SESSION['customer_name'] = (string) $user['full_name'];
    $_SESSION['customer_phone'] = (string) $user['phone'];
    $_SESSION['customer_email'] = (string) ($user['email'] ?? '');
    $_SESSION['customer_csrf'] = bin2hex(random_bytes(32));
    $_SESSION['customer_created_at'] = time();
    $_SESSION['customer_last_activity'] = time();
}
