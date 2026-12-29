<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/customer_auth.php';
require_once __DIR__ . '/../../../src/login_rate_limit.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireCustomerCsrf();
$data = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($data)) {
    respond(['error' => 'اطلاعات ارسالی معتبر نیست.'], 422);
}

$phone = preg_replace('/\\s+/', '', trim((string) ($data['phone'] ?? '')));
$password = (string) ($data['password'] ?? '');
$phone = strtr($phone, [
    '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
    '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
]);

if (
    $phone === '' ||
    strlen($phone) > 30 ||
    !preg_match('/^\\+?[0-9]{10,15}$/', $phone) ||
    $password === '' ||
    strlen($password) > 4096
) {
    respond(['error' => 'شماره همراه یا رمز عبور معتبر نیست.'], 422);
}

try {
    $db = database();
    enforceLoginRateLimit($db, $phone);
    $statement = $db->prepare(
        "SELECT id, full_name, phone, email, password_hash
         FROM users
         WHERE phone = :phone AND role = 'customer' AND is_active = 1
         LIMIT 1"
    );
    $statement->execute(['phone' => $phone]);
    $user = $statement->fetch();

    if (!$user || !password_verify($password, (string) $user['password_hash'])) {
        recordFailedLogin($db, $phone);
        usleep(350000);
        respond(['error' => 'شماره همراه یا رمز عبور اشتباه است.'], 401);
    }

    clearLoginAttempts($db, $phone);
    establishCustomerSession($user);
    respond([
        'success' => true,
        'customer' => currentCustomer(),
        'csrf_token' => customerCsrfToken(),
    ]);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'ورود انجام نشد.'], 500);
}
