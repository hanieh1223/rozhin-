<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';
require_once __DIR__ . '/../../../src/login_rate_limit.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireAdminCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) {
    respond(['error' => 'اطلاعات ارسالی معتبر نیست.'], 422);
}

$identifier = trim((string) ($payload['identifier'] ?? ''));
$password = (string) ($payload['password'] ?? '');
if ($identifier === '' || $password === '' || strlen($identifier) > 190 || strlen($password) > 4096) {
    respond(['error' => 'نام کاربری و رمز عبور را وارد کنید.'], 422);
}

try {
    $db = database();
    enforceLoginRateLimit($db, $identifier);
    $statement = $db->prepare(
        "SELECT id, full_name, phone, password_hash
         FROM users
         WHERE role = 'admin' AND is_active = 1 AND (email = :email OR phone = :phone)
         LIMIT 1"
    );
    $statement->execute(['email' => $identifier, 'phone' => $identifier]);
    $user = $statement->fetch();

    if (!$user || !password_verify($password, (string) $user['password_hash'])) {
        recordFailedLogin($db, $identifier);
        usleep(350000);
        respond(['error' => 'اطلاعات ورود صحیح نیست.'], 401);
    }

    clearLoginAttempts($db, $identifier);
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $user['id'];
    $_SESSION['admin_name'] = (string) $user['full_name'];
    $_SESSION['admin_phone'] = (string) $user['phone'];
    $_SESSION['admin_created_at'] = time();
    $_SESSION['admin_last_activity'] = time();
    $_SESSION['admin_csrf'] = bin2hex(random_bytes(32));

    respond([
        'authenticated' => true,
        'admin' => [
            'id' => (int) $user['id'],
            'name' => (string) $user['full_name'],
            'phone' => (string) $user['phone'],
        ],
        'csrf_token' => $_SESSION['admin_csrf'],
    ]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'در حال حاضر ورود امکان‌پذیر نیست.'], 500);
}
