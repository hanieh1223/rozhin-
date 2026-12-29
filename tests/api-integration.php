<?php
declare(strict_types=1);

$host = getenv('ROZHIN_DB_HOST') ?: '127.0.0.1';
$name = getenv('ROZHIN_DB_NAME') ?: 'roz_hin_fresh';
$port = getenv('ROZHIN_DB_PORT') ?: '3306';
$user = getenv('ROZHIN_DB_USER') ?: 'root';
$passwordValue = getenv('ROZHIN_DB_PASSWORD');
$password = $passwordValue === false ? 'root' : $passwordValue;
$dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $name);
require_once dirname(__DIR__) . '/backend/src/pricing.php';

$db = new PDO($dsn, $user, $password, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);
$baseUrl = 'http://127.0.0.1:8080/api';
$customerCookies = sys_get_temp_dir() . '/rozhin-ci-customer.cookies';
$adminCookies = sys_get_temp_dir() . '/rozhin-ci-admin.cookies';
$otherCustomerCookies = sys_get_temp_dir() . '/rozhin-ci-other-customer.cookies';
file_put_contents($customerCookies, '');
file_put_contents($adminCookies, '');
file_put_contents($otherCustomerCookies, '');

function expect(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

function api(string $path, string $method, ?array $payload, ?string $csrf, string $cookieFile): array
{
    global $baseUrl;
    $headers = ['Accept: application/json'];
    if ($payload !== null) {
        $headers[] = 'Content-Type: application/json';
    }
    if ($csrf !== null) {
        $headers[] = 'X-CSRF-Token: ' . $csrf;
    }

    $curl = curl_init($baseUrl . $path);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_COOKIEFILE => $cookieFile,
        CURLOPT_COOKIEJAR => $cookieFile,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 10,
    ]);
    if ($payload !== null) {
        curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
    }
    $body = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $error = curl_error($curl);
    curl_close($curl);

    if ($body === false) {
        throw new RuntimeException('API request failed: ' . $error);
    }
    $json = json_decode((string) $body, true);
    if (!is_array($json)) {
        throw new RuntimeException('API returned invalid JSON for ' . $path . ': ' . $body);
    }
    return [$status, $json];
}

try {
    $pricingSettings = [
        'gold_rate_18k_irr_per_gram' => '75000000',
        'default_profit_percent' => '7',
        'default_tax_percent' => '10',
        'price_rounding_irr' => '1000',
    ];
    $overflowRejected = false;
    try {
        calculateProductPrice($db, ['weight_gram' => '1e308', 'karat' => 18], $pricingSettings);
    } catch (DomainException $error) {
        $overflowRejected = true;
    }
    expect($overflowRejected, 'Educational pricing must reject values that overflow numeric calculations.');

    [$status, $health] = api('/health.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && ($health['database'] ?? '') === 'connected', 'Database health endpoint failed.');
    [$goldStatus, $goldRate] = api('/gold-price.php', 'GET', null, null, $customerCookies);
    [$goldStatusAgain, $goldRateAgain] = api('/gold-price.php', 'GET', null, null, $customerCookies);
    expect(
        $goldStatus === 200 &&
        $goldStatusAgain === 200 &&
        !empty($goldRate['data']['demo']) &&
        (int) ($goldRate['data']['price_irr'] ?? 0) === 75000000 &&
        ($goldRate['data']['updated_at'] ?? '') === ($goldRateAgain['data']['updated_at'] ?? ''),
        'Demo gold rate must be labeled and retain its stored update timestamp between reads.'
    );
    [$status] = api('/customer/orders.php', 'GET', null, null, $customerCookies);
    expect($status === 401, 'Customer order history was accessible without authentication.');
    [$status] = api('/admin/overview.php', 'GET', null, null, $adminCookies);
    expect($status === 401, 'Administrator overview was accessible without authentication.');
    [$status] = api('/admin/inventory.php', 'GET', null, null, $adminCookies);
    expect($status === 401, 'Administrator inventory history was accessible without authentication.');
    [$status] = api('/admin/commerce-settings.php', 'GET', null, null, $adminCookies);
    expect($status === 401, 'Administrator commerce settings were accessible without authentication.');
    [$status] = api('/admin/shipping-methods.php', 'GET', null, null, $adminCookies);
    expect($status === 401, 'Administrator shipping management was accessible without authentication.');
    [$status] = api('/customer/register.php', 'POST', [
        'full_name' => 'درخواست نامعتبر',
        'phone' => '09121111111',
        'password' => 'InvalidRequestPassword!',
    ], null, $customerCookies);
    expect($status === 419, 'Customer registration accepted a request without a CSRF token.');

    $categoryId = (int) $db->query('SELECT id FROM categories WHERE is_active = 1 ORDER BY id LIMIT 1')->fetchColumn();
    expect($categoryId > 0, 'No active category is available for API test.');

    $suffix = bin2hex(random_bytes(4));
    $productInsert = $db->prepare(
        "INSERT INTO products
         (category_id, sku, slug, name, price_irr, stock_quantity, status, is_active, is_featured)
         VALUES (:category_id, :sku, :slug, :name, 1250000, 5, 'active', 1, 0)"
    );
    $productInsert->execute([
        'category_id' => $categoryId,
        'sku' => 'CI-' . $suffix,
        'slug' => 'ci-product-' . $suffix,
        'name' => 'محصول آزمایشی CI',
    ]);
    $productId = (int) $db->lastInsertId();

    [$status, $categories] = api('/categories.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && count($categories['data'] ?? []) >= 5, 'Public categories API failed.');
    [$status, $shippingOptions] = api('/shipping-methods.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && count($shippingOptions['data'] ?? []) >= 2 && !empty($shippingOptions['demo']), 'Public demo shipping methods API failed.');
    [$status, $products] = api('/products.php', 'GET', null, null, $customerCookies);
    $publicProduct = null;
    foreach ($products['data'] ?? [] as $row) {
        if ((int) $row['id'] === $productId) {
            $publicProduct = $row;
            break;
        }
    }
    expect($status === 200 && is_array($publicProduct) && (int) $publicProduct['price_irr'] === 1250000, 'Public product catalog API failed.');
    [$status] = api('/products.php?q=' . str_repeat('x', 401), 'GET', null, null, $customerCookies);
    expect($status === 422, 'Public product search accepted an oversized query.');

    $adminInsert = $db->prepare(
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
         VALUES ('مدیر آزمون', :email, :phone, :password_hash, 'admin', 1)"
    );
    $adminInsert->execute([
        'email' => 'admin-' . $suffix . '@example.test',
        'phone' => '0999' . substr($suffix, 0, 7),
        'password_hash' => password_hash('AdminPassword123!', PASSWORD_DEFAULT),
    ]);

    [$status, $session] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && !empty($session['csrf_token']), 'Customer CSRF session could not be initialized.');
    [$status, $registered] = api('/customer/register.php', 'POST', [
        'full_name' => 'کاربر آزمون',
        'phone' => '09120000000',
        'email' => 'customer-ci@example.test',
        'password' => 'CustomerPassword123!',
    ], $session['csrf_token'], $customerCookies);
    expect($status === 201 && !empty($registered['success']), 'Customer registration API failed.');

    [$status, $session] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && !empty($session['authenticated']) && !empty($session['csrf_token']), 'Customer session was not established after registration.');
    $customerCsrf = $session['csrf_token'];
    [$status] = api('/customer/orders.php', 'POST', [], null, $customerCookies);
    expect($status === 419, 'Customer order creation accepted a request without a CSRF token.');

    $shippingMethodId = (int) $db->query('SELECT id FROM shipping_methods WHERE is_active=1 ORDER BY sort_order,id LIMIT 1')->fetchColumn();
    expect($shippingMethodId > 0, 'No active demo shipping method was seeded.');
    [$invalidCustomerShippingStatus] = api('/customer/orders.php', 'POST', [
        'receiver_name' => 'کاربر آزمون',
        'receiver_phone' => '09120000000',
        'province' => 'تهران',
        'city' => 'تهران',
        'postal_code' => '1234567890',
        'shipping_address' => 'خیابان آزمایش، پلاک ۱۲، واحد ۳',
        'shipping_method_id' => 'invalid-id',
        'items' => [['product_id' => $productId, 'quantity' => 1]],
    ], $customerCsrf, $customerCookies);
    expect($invalidCustomerShippingStatus === 422, 'Customer checkout must reject a malformed supplied shipping method instead of silently choosing a different one.');
    [$status, $created] = api('/customer/orders.php', 'POST', [
        'receiver_name' => 'کاربر آزمون',
        'receiver_phone' => '09120000000',
        'province' => 'تهران',
        'city' => 'تهران',
        'postal_code' => '1234567890',
        'shipping_address' => 'خیابان آزمایش، پلاک ۱۲، واحد ۳',
        'shipping_method_id' => $shippingMethodId,
        'items' => [['product_id' => $productId, 'quantity' => 2]],
    ], $customerCsrf, $customerCookies);
    expect($status === 201 && ($created['order']['total_amount_irr'] ?? 0) === 3700000 && ($created['order']['shipping_cost_irr'] ?? 0) === 1200000, 'Customer order creation failed: HTTP ' . $status . ' ' . json_encode($created, JSON_UNESCAPED_UNICODE));
    $orderId = (int) $created['order']['id'];
    [$historyStatus, $history] = api('/customer/orders.php', 'GET', null, null, $customerCookies);
    $historyOrder = $history['data'][0] ?? [];
    expect(
        $historyStatus === 200 &&
        (int) ($historyOrder['id'] ?? 0) === $orderId &&
        count($historyOrder['items'] ?? []) === 1 &&
        ($historyOrder['items'][0]['product_name'] ?? '') === 'محصول آزمایشی CI',
        'Customer order history must include the purchased item snapshot.'
    );
    $snapshotQuery = $db->prepare('SELECT unit_price_irr, pricing_snapshot FROM order_items WHERE order_id=:id LIMIT 1');
    $snapshotQuery->execute(['id' => $orderId]);
    $orderSnapshot = $snapshotQuery->fetch();
    $manualSnapshot = json_decode((string) ($orderSnapshot['pricing_snapshot'] ?? ''), true);
    expect((int) $orderSnapshot['unit_price_irr'] === 1250000 && ($manualSnapshot['mode'] ?? '') === 'manual' && ($manualSnapshot['formula_version'] ?? '') === 'manual-v1', 'Manual product pricing snapshot was not preserved correctly.');

    $stock = $db->prepare('SELECT stock_quantity FROM products WHERE id = :id');
    $stock->execute(['id' => $productId]);
    expect((int) $stock->fetchColumn() === 3, 'Order creation did not reserve stock.');

    $expire = $db->prepare('UPDATE orders SET reservation_expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE id = :id');
    $expire->execute(['id' => $orderId]);
    [$status, $orders] = api('/customer/orders.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && ($orders['data'][0]['status'] ?? '') === 'cancelled', 'Expired unpaid order was not cancelled.');

    $stock->execute(['id' => $productId]);
    expect((int) $stock->fetchColumn() === 5, 'Expired order did not release reserved stock.');
    $movement = $db->prepare("SELECT COUNT(*) FROM inventory_movements WHERE reference_type='order' AND reference_id=:id AND movement_type IN ('reservation','release')");
    $movement->execute(['id' => $orderId]);
    expect((int) $movement->fetchColumn() === 2, 'Reservation and release movements were not both recorded.');

    [$oversizedPasswordStatus] = api('/customer/login.php', 'POST', [
        'phone' => '09120000002',
        'password' => str_repeat('x', 4097),
    ], $customerCsrf, $customerCookies);
    expect($oversizedPasswordStatus === 422, 'Customer login must reject oversized password input before password verification.');

    for ($attempt = 0; $attempt < 8; $attempt++) {
        [$status] = api('/customer/login.php', 'POST', [
            'phone' => '09120000001',
            'password' => 'IncorrectPassword!',
        ], $customerCsrf, $customerCookies);
        expect($status === 401, 'Invalid customer login did not return 401 before the rate limit.');
    }
    [$status] = api('/customer/login.php', 'POST', [
        'phone' => '09120000001',
        'password' => 'IncorrectPassword!',
    ], $customerCsrf, $customerCookies);
    expect($status === 429, 'Customer login rate limiting did not return 429 after eight failures.');

    [$status, $adminSession] = api('/admin/session.php', 'GET', null, null, $adminCookies);
    expect($status === 200 && !empty($adminSession['csrf_token']), 'Admin CSRF session could not be initialized.');
    [$status, $adminLogin] = api('/admin/login.php', 'POST', [
        'identifier' => 'admin-' . $suffix . '@example.test',
        'password' => 'AdminPassword123!',
    ], $adminSession['csrf_token'], $adminCookies);
    expect($status === 200 && !empty($adminLogin['authenticated']), 'Administrator login API failed.');
    [$status, $commerceSettings] = api('/admin/commerce-settings.php', 'GET', null, null, $adminCookies);
    expect($status === 200 && ($commerceSettings['data']['gold_rate_18k_irr_per_gram'] ?? 0) === 75000000, 'Admin demo pricing settings API failed.');
    [$status, $savedSettings] = api('/admin/commerce-settings.php', 'POST', [
        'gold_rate_18k_irr_per_gram' => 75000000,
        'default_profit_percent' => 7,
        'default_tax_percent' => 10,
        'price_rounding_irr' => 1000,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($savedSettings['success']), 'Admin demo pricing settings could not be saved.');
    [$status, $shippingRows] = api('/admin/shipping-methods.php', 'GET', null, null, $adminCookies);
    expect($status === 200 && count($shippingRows['data'] ?? []) >= 2, 'Admin shipping methods API failed.');
    [$status, $newShipping] = api('/admin/shipping-methods.php', 'POST', [
        'code' => 'ci-shipping-' . $suffix,
        'name' => 'روش ارسال آزمون',
        'description' => 'روش آزمایشی یکپارچه',
        'fee_irr' => 900000,
        'free_shipping_threshold_irr' => null,
        'min_delivery_days' => 1,
        'max_delivery_days' => 2,
        'sort_order' => 99,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 201 && !empty($newShipping['id']), 'Admin shipping method creation failed.');
    [$status, $shippingUpdate] = api('/admin/shipping-methods.php', 'POST', [
        'id' => (int) $newShipping['id'],
        'code' => 'ci-shipping-' . $suffix,
        'name' => 'روش ارسال آزمون ویرایش‌شده',
        'description' => 'ویرایش روش آزمایشی',
        'fee_irr' => 950000,
        'free_shipping_threshold_irr' => null,
        'min_delivery_days' => 2,
        'max_delivery_days' => 3,
        'sort_order' => 99,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($shippingUpdate['success']), 'Admin shipping method update failed.');
    [$status, $shippingArchive] = api('/admin/shipping-methods.php', 'POST', [
        'action' => 'archive',
        'id' => (int) $newShipping['id'],
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($shippingArchive['success']), 'Admin shipping method archive failed.');

    [$status, $logout] = api('/customer/logout.php', 'POST', null, $customerCsrf, $customerCookies);
    expect($status === 200 && !empty($logout['success']), 'Customer logout API failed.');
    [$status, $loggedOutSession] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && empty($loggedOutSession['authenticated']), 'Customer logout did not invalidate the session.');
    [$status, $newCustomerSession] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && !empty($newCustomerSession['csrf_token']), 'Customer session could not be reinitialized after logout.');
    [$status, $customerLogin] = api('/customer/login.php', 'POST', [
        'phone' => '09120000000',
        'password' => 'CustomerPassword123!',
    ], $newCustomerSession['csrf_token'], $customerCookies);
    expect($status === 200 && !empty($customerLogin['success']), 'Customer could not log in again after logout.');
    [$status, $sessionAfterLogin] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && !empty($sessionAfterLogin['authenticated']), 'Customer session was not re-established after login.');
    $customerCsrf = $sessionAfterLogin['csrf_token'];

    [$status, $paymentOrder] = api('/customer/orders.php', 'POST', [
        'receiver_name' => 'کاربر آزمون',
        'receiver_phone' => '09120000000',
        'province' => 'تهران',
        'city' => 'تهران',
        'postal_code' => '1234567890',
        'shipping_address' => 'خیابان آزمایش، پلاک ۱۲، واحد ۳',
        'shipping_method_id' => $shippingMethodId,
        'items' => [['product_id' => $productId, 'quantity' => 1]],
    ], $customerCsrf, $customerCookies);
    expect($status === 201, 'Payment test order could not be created.');
    $paymentOrderId = (int) $paymentOrder['order']['id'];
    [$status, $paymentView] = api('/customer/payment.php?order_id=' . $paymentOrderId, 'GET', null, null, $customerCookies);
    expect($status === 200 && ($paymentView['data']['total_amount_irr'] ?? 0) === 2450000, 'Payment summary omitted shipping cost.');
    [$status] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'success',
        'idempotency_key' => 'test-payment-key-no-csrf-001',
    ], null, $customerCookies);
    expect($status === 419, 'Simulated payment accepted a request without CSRF.');
    $failureKey = 'test-payment-failure-key-0001';
    [$status, $failedPayment] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'failure',
        'idempotency_key' => $failureKey,
    ], $customerCsrf, $customerCookies);
    expect($status === 201 && ($failedPayment['payment']['status'] ?? '') === 'failed', 'Simulated payment failure scenario failed.');
    [$status, $replayedPayment] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'success',
        'idempotency_key' => $failureKey,
    ], $customerCsrf, $customerCookies);
    expect($status === 200 && !empty($replayedPayment['replayed']) && ($replayedPayment['payment']['status'] ?? '') === 'failed', 'Payment idempotency did not return the original result.');
    $cancelKey = 'test-payment-cancel-key-0003';
    [$status, $cancelledPayment] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'cancel',
        'idempotency_key' => $cancelKey,
    ], $customerCsrf, $customerCookies);
    expect($status === 201 && ($cancelledPayment['payment']['status'] ?? '') === 'failed', 'Simulated payment cancellation scenario failed.');
    [$status, $cancelView] = api('/customer/payment.php?order_id=' . $paymentOrderId, 'GET', null, null, $customerCookies);
    expect(
        $status === 200 &&
        is_array($cancelView['data']['last_payment']['gateway_response'] ?? null) &&
        ($cancelView['data']['last_payment']['gateway_response']['scenario'] ?? '') === 'cancel',
        'Payment summary did not expose the decoded cancellation result.'
    );
    $successKey = 'test-payment-success-key-0002';
    [$status, $successfulPayment] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'success',
        'idempotency_key' => $successKey,
    ], $customerCsrf, $customerCookies);
    expect($status === 201 && ($successfulPayment['payment']['status'] ?? '') === 'successful' && ($successfulPayment['order_status'] ?? '') === 'paid', 'Simulated successful payment did not mark the order paid.');
    [$status, $successReplay] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'success',
        'idempotency_key' => $successKey,
    ], $customerCsrf, $customerCookies);
    expect($status === 200 && !empty($successReplay['replayed']) && ($successReplay['payment']['status'] ?? '') === 'successful', 'Successful payment idempotency replay failed.');

    $otherCustomerInsert = $db->prepare(
        "INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
         VALUES ('مشتری دوم آزمون', 'other-customer-ci@example.test', '09120000002', :password_hash, 'customer', 1)"
    );
    $otherCustomerInsert->execute([
        'password_hash' => password_hash('OtherCustomerPassword123!', PASSWORD_DEFAULT),
    ]);
    [$status, $otherSession] = api('/customer/session.php', 'GET', null, null, $otherCustomerCookies);
    expect($status === 200 && !empty($otherSession['csrf_token']), 'Second customer CSRF session could not be initialized.');
    [$status, $otherLogin] = api('/customer/login.php', 'POST', [
        'phone' => '09120000002',
        'password' => 'OtherCustomerPassword123!',
    ], $otherSession['csrf_token'], $otherCustomerCookies);
    expect($status === 200 && !empty($otherLogin['success']), 'Second customer login failed.');
    [$status] = api('/customer/payment.php', 'POST', [
        'order_id' => $paymentOrderId,
        'scenario' => 'success',
        'idempotency_key' => $failureKey,
    ], $otherLogin['csrf_token'] ?? null, $otherCustomerCookies);
    expect($status === 409, 'A different customer could replay another customer payment idempotency key.');
    $paidStatus = $db->prepare('SELECT status, reservation_expires_at FROM orders WHERE id=:id');
    $paidStatus->execute(['id' => $paymentOrderId]);
    $paidRow = $paidStatus->fetch();
    expect($paidRow['status'] === 'paid' && $paidRow['reservation_expires_at'] === null, 'Successful payment did not finalize the order reservation.');

    [$status] = api('/admin/orders.php', 'POST', [
        'id' => $paymentOrderId,
        'status' => 'processing',
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin could not move a paid order to processing.');
    [$status] = api('/admin/orders.php', 'POST', [
        'id' => $paymentOrderId,
        'status' => 'shipped',
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin could not mark a paid order as shipped.');
    $trackingQuery = $db->prepare('SELECT shipping_tracking_code, shipped_at FROM orders WHERE id = :id');
    $trackingQuery->execute(['id' => $paymentOrderId]);
    $tracking = $trackingQuery->fetch();
    expect(preg_match('/^RZ[0-9]{6}[A-F0-9]{8}$/', (string) $tracking['shipping_tracking_code']) === 1 && !empty($tracking['shipped_at']), 'Shipping simulation did not persist a tracking code and shipment date.');
    [$status] = api('/admin/orders.php', 'POST', [
        'id' => $paymentOrderId,
        'status' => 'completed',
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin could not mark the simulated shipment as delivered.');
    $deliveredAt = $db->prepare('SELECT delivered_at FROM orders WHERE id = :id');
    $deliveredAt->execute(['id' => $paymentOrderId]);
    expect(!empty($deliveredAt->fetchColumn()), 'Completed order did not persist its delivery timestamp.');
    [$cancelCompletedStatus] = api('/admin/orders.php', 'POST', [
        'id' => $paymentOrderId,
        'status' => 'cancelled',
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    $completedStatus = $db->prepare('SELECT status FROM orders WHERE id = :id');
    $completedStatus->execute(['id' => $paymentOrderId]);
    expect(
        $cancelCompletedStatus === 409 && $completedStatus->fetchColumn() === 'completed',
        'A completed paid order must not be cancelled through the ordinary status endpoint.'
    );

    [$status, $customerOrderRows] = api('/customer/orders.php', 'GET', null, null, $customerCookies);
    $customerTrackedOrder = null;
    foreach ($customerOrderRows['data'] ?? [] as $row) {
        if ((int) $row['id'] === $paymentOrderId) {
            $customerTrackedOrder = $row;
            break;
        }
    }
    expect($status === 200 && is_array($customerTrackedOrder) && !empty($customerTrackedOrder['shipping_tracking_code']), 'Customer order history did not expose the simulated tracking code.');


    [$status] = api('/admin/products.php', 'POST', [], null, $adminCookies);
    expect($status === 419, 'Administrator product mutation accepted a request without a CSRF token.');

    [$status, $parentCategory] = api('/admin/categories.php', 'POST', [
        'name' => 'دسته والد آزمون',
        'slug' => 'ci-parent-' . $suffix,
        'description' => '',
        'parent_id' => null,
        'sort_order' => 90,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 201 && !empty($parentCategory['id']), 'Admin category creation API failed.');
    $parentCategoryId = (int) $parentCategory['id'];
    [$status, $childCategory] = api('/admin/categories.php', 'POST', [
        'name' => 'دسته فرزند آزمون',
        'slug' => 'ci-child-' . $suffix,
        'description' => '',
        'parent_id' => $parentCategoryId,
        'sort_order' => 91,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 201 && !empty($childCategory['id']), 'Admin child category creation API failed.');
    [$status] = api('/admin/categories.php', 'POST', [
        'id' => $parentCategoryId,
        'name' => 'دسته والد آزمون',
        'slug' => 'ci-parent-' . $suffix,
        'description' => '',
        'parent_id' => (int) $childCategory['id'],
        'sort_order' => 90,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 422, 'Admin category API allowed a parent-child cycle.');
    [$status] = api('/admin/categories.php', 'POST', [
        'id' => $parentCategoryId,
        'name' => 'دسته والد آزمون',
        'slug' => 'ci-parent-' . $suffix,
        'description' => '',
        'parent_id' => null,
        'sort_order' => 90,
        'is_active' => false,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 409, 'Admin category update allowed deactivating a parent with an active child.');
    [$status] = api('/admin/categories.php', 'POST', [
        'action' => 'archive',
        'id' => $parentCategoryId,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 409, 'Admin category archive allowed deactivating a parent with an active child.');
    [$status] = api('/admin/categories.php', 'POST', [
        'action' => 'archive',
        'id' => (int) $childCategory['id'],
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin child category archive API failed.');
    [$status] = api('/admin/categories.php', 'POST', [
        'action' => 'archive',
        'id' => $parentCategoryId,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin parent category archive failed after child deactivation.');

    $managedProduct = [
        'name' => 'محصول مدیریتی آزمون',
        'sku' => 'CI-ADMIN-' . $suffix,
        'slug' => 'ci-admin-' . $suffix,
        'category_id' => $categoryId,
        'description' => 'محصول آزمایشی برای بررسی پنل مدیریت',
        'price_irr' => 2100000,
        'stock_quantity' => 4,
        'weight_gram' => 1.25,
        'karat' => 18,
        'labor_fee_irr' => 100000,
        'status' => 'active',
        'is_featured' => false,
    ];
    $zeroPriceProduct = $managedProduct;
    $zeroPriceProduct['price_irr'] = 0;
    $zeroPriceProduct['weight_gram'] = null;
    $zeroPriceProduct['karat'] = null;
    [$status] = api('/admin/products.php', 'POST', $zeroPriceProduct, $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 422, 'Admin API allowed an active product with a zero sale price.');
    [$status, $createdProduct] = api('/admin/products.php', 'POST', $managedProduct, $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 201 && !empty($createdProduct['id']), 'Admin product creation API failed.');
    $managedProductId = (int) $createdProduct['id'];
    $calculatedPrice = $db->prepare('SELECT price_irr FROM products WHERE id = :id');
    $calculatedPrice->execute(['id' => $managedProductId]);
    expect((int) $calculatedPrice->fetchColumn() === 101086000, 'Educational gold pricing formula did not persist the expected rounded price.');

    [$status, $commerceSettings] = api('/admin/commerce-settings.php', 'GET', null, null, $adminCookies);
    expect(
        $status === 200 &&
        (int) ($commerceSettings['data']['gold_rate_18k_irr_per_gram'] ?? 0) === 75000000,
        'Admin could not read the initial educational pricing settings.'
    );
    [$status] = api('/admin/commerce-settings.php', 'POST', [
        'gold_rate_18k_irr_per_gram' => 80000000,
        'default_profit_percent' => 7,
        'default_tax_percent' => 10,
        'price_rounding_irr' => 1000,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200, 'Admin could not save educational pricing settings.');
    $calculatedPrice->execute(['id' => $managedProductId]);
    expect((int) $calculatedPrice->fetchColumn() === 107818000, 'Saving a new gold rate did not recalculate and persist formula-based product prices.');
    [$status, $updatedGoldRate] = api('/gold-price.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && (int) ($updatedGoldRate['data']['price_irr'] ?? 0) === 80000000, 'Public demo gold-rate endpoint did not reflect the saved administrator rate.');
    [$status] = api('/admin/commerce-settings.php', 'POST', [
        'gold_rate_18k_irr_per_gram' => 80000000,
        'default_profit_percent' => 7,
        'default_tax_percent' => 101,
        'price_rounding_irr' => 1000,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 422, 'Admin pricing settings accepted an invalid tax percentage.');

    [$status, $createdShippingMethod] = api('/admin/shipping-methods.php', 'POST', [
        'code' => 'ci-test-shipping',
        'name' => 'ارسال آزمایشی تست',
        'description' => 'روش ارسال فقط برای آزمون CI',
        'fee_irr' => 800000,
        'free_shipping_threshold_irr' => null,
        'min_delivery_days' => 1,
        'max_delivery_days' => 2,
        'sort_order' => 99,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 201 && !empty($createdShippingMethod['id']), 'Admin could not create a shipping method.');
    $shippingMethodId = (int) $createdShippingMethod['id'];
    [$missingShippingUpdateStatus] = api('/admin/shipping-methods.php', 'POST', [
        'id' => 999999999,
        'code' => 'ci-missing-shipping',
        'name' => 'روش ارسال ناموجود',
        'fee_irr' => 1000,
        'min_delivery_days' => 1,
        'max_delivery_days' => 2,
        'sort_order' => 100,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($missingShippingUpdateStatus === 404, 'Updating a nonexistent shipping method must return 404.');
    [$invalidShippingIdStatus] = api('/admin/shipping-methods.php', 'POST', [
        'id' => 'invalid-id',
        'code' => 'ci-invalid-id-shipping',
        'name' => 'روش ارسال نباید ساخته شود',
        'fee_irr' => 1000,
        'min_delivery_days' => 1,
        'max_delivery_days' => 2,
        'sort_order' => 100,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    $invalidShippingCount = $db->query("SELECT COUNT(*) FROM shipping_methods WHERE code = 'ci-invalid-id-shipping'")->fetchColumn();
    expect($invalidShippingIdStatus === 422 && (int) $invalidShippingCount === 0, 'Malformed shipping method IDs must be rejected without creating a record.');
    [$status, $updatedShippingMethod] = api('/admin/shipping-methods.php', 'POST', [
        'id' => $shippingMethodId,
        'code' => 'ci-test-shipping',
        'name' => 'ارسال آزمایشی ویرایش‌شده',
        'description' => 'هزینه به‌روزشده در آزمون CI',
        'fee_irr' => 900000,
        'free_shipping_threshold_irr' => null,
        'min_delivery_days' => 1,
        'max_delivery_days' => 3,
        'sort_order' => 99,
        'is_active' => true,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && (int) ($updatedShippingMethod['id'] ?? 0) === $shippingMethodId, 'Admin could not update a shipping method.');
    [$status] = api('/admin/shipping-methods.php', 'POST', [
        'action' => 'archive',
        'id' => $shippingMethodId,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    $shippingStatus = $db->prepare('SELECT fee_irr, is_active FROM shipping_methods WHERE id = :id');
    $shippingStatus->execute(['id' => $shippingMethodId]);
    $savedShippingMethod = $shippingStatus->fetch();
    expect($status === 200 && (int) $savedShippingMethod['fee_irr'] === 900000 && (int) $savedShippingMethod['is_active'] === 0, 'Shipping method changes were not persisted in MySQL.');
    $managedProduct['id'] = $managedProductId;
    $managedProduct['stock_quantity'] = 6;
    [$status, $updatedProduct] = api('/admin/products.php', 'POST', $managedProduct, $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($updatedProduct['success']), 'Admin product update API failed.');
    $stockAudit = $db->prepare("SELECT COUNT(*) FROM inventory_movements WHERE product_id=:id AND movement_type IN ('in','adjustment')");
    $stockAudit->execute(['id' => $managedProductId]);
    expect((int) $stockAudit->fetchColumn() === 2, 'Product creation and stock adjustment were not audited.');
    [$status, $archivedProduct] = api('/admin/products.php', 'POST', [
        'action' => 'delete',
        'id' => $managedProductId,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($archivedProduct['success']), 'Admin product archive API failed.');

    [$status, $inventory] = api('/admin/inventory.php', 'GET', null, null, $adminCookies);
    expect($status === 200 && count($inventory['data'] ?? []) >= 4, 'Admin inventory history did not return reservation and stock adjustment movements.');

    [$status, $overview] = api('/admin/overview.php', 'GET', null, null, $adminCookies);
    expect($status === 200 && ($overview['data']['total_orders'] ?? 0) >= 1, 'Admin overview API failed.');
    [$status, $adminOrders] = api('/admin/orders.php', 'GET', null, null, $adminCookies);
    expect($status === 200, 'Admin orders API failed.');
    $testOrder = null;
    foreach ($adminOrders['data'] ?? [] as $row) {
        if ((int) $row['id'] === $orderId) {
            $testOrder = $row;
            break;
        }
    }
    expect(is_array($testOrder) && count($testOrder['items'] ?? []) === 1, 'Admin order API did not include order line items.');
    $paidAdminOrder = null;
    foreach ($adminOrders['data'] ?? [] as $row) {
        if ((int) $row['id'] === $paymentOrderId) {
            $paidAdminOrder = $row;
            break;
        }
    }
    expect(
        is_array($paidAdminOrder) &&
        ($paidAdminOrder['last_payment']['status'] ?? '') === 'successful' &&
        !empty($paidAdminOrder['shipping_tracking_code']),
        'Admin order list did not expose the latest successful payment and shipment tracking.'
    );

    [$status, $customers] = api('/admin/customers.php', 'GET', null, null, $adminCookies);
    expect($status === 200, 'Admin customers API failed.');
    $testCustomer = null;
    foreach ($customers['data'] ?? [] as $row) {
        if (($row['phone'] ?? '') === '09120000000') {
            $testCustomer = $row;
            break;
        }
    }
    expect(is_array($testCustomer), 'Registered customer was not returned by admin customer list.');
    [$status, $deactivation] = api('/admin/customers.php', 'POST', [
        'id' => (int) $testCustomer['id'],
        'is_active' => 0,
    ], $adminLogin['csrf_token'] ?? null, $adminCookies);
    expect($status === 200 && !empty($deactivation['success']), 'Admin customer deactivation API failed.');
    [$status, $session] = api('/customer/session.php', 'GET', null, null, $customerCookies);
    expect($status === 200 && empty($session['authenticated']), 'Deactivated customer session was not invalidated.');

    $db->exec("UPDATE store_settings SET setting_value = '0' WHERE setting_key = 'commerce_demo_mode'");
    [$status] = api('/customer/payment.php?order_id=' . $paymentOrderId, 'GET', null, null, $otherCustomerCookies);
    $db->exec("UPDATE store_settings SET setting_value = '1' WHERE setting_key = 'commerce_demo_mode'");
    expect($status === 503, 'Simulated payment remained available after demo mode was disabled.');

    fwrite(STDOUT, "PHP API integration checks passed.\n");
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
} finally {
    @unlink($customerCookies);
    @unlink($adminCookies);
    @unlink($otherCustomerCookies);
}
