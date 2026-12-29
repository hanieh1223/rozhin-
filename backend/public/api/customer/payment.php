<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/customer_auth.php';
require_once __DIR__ . '/../../../src/order_reservations.php';
require_once __DIR__ . '/../../../src/pricing.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

$customer = requireCustomer();
$db = database();
$commerceSettings = getStoreSettings($db);
if (($commerceSettings['commerce_demo_mode'] ?? '0') !== '1') {
    respond(['error' => 'درگاه پرداخت واقعی پیکربندی نشده است؛ پرداخت آزمایشی غیرفعال است.'], 503);
}
try {
    expireUnpaidOrders($db);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'بررسی مهلت پرداخت سفارش ناموفق بود.'], 503);
}

if ($method === 'GET') {
    $orderId = filter_var($_GET['order_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$orderId || $orderId < 1) respond(['error' => 'شناسه سفارش معتبر نیست.'], 422);
    $orderQuery = $db->prepare(
        'SELECT id, order_number, subtotal_irr, shipping_cost_irr, total_amount_irr,
                status, reservation_expires_at, shipping_method_name
         FROM orders WHERE id = :id AND user_id = :user_id LIMIT 1'
    );
    $orderQuery->execute(['id' => $orderId, 'user_id' => $customer['id']]);
    $order = $orderQuery->fetch();
    if (!$order) respond(['error' => 'سفارش پیدا نشد.'], 404);
    $paymentQuery = $db->prepare(
        'SELECT payment_method, gateway_name, transaction_id, amount_irr, status,
                gateway_response, paid_at, created_at
         FROM payments WHERE order_id = :id ORDER BY id DESC LIMIT 1'
    );
    $paymentQuery->execute(['id' => $orderId]);
    $lastPayment = $paymentQuery->fetch() ?: null;
    if ($lastPayment && is_string($lastPayment['gateway_response'] ?? null)) {
        $lastPayment['gateway_response'] = json_decode($lastPayment['gateway_response'], true);
    }
    $order['last_payment'] = $lastPayment;
    respond(['data' => $order, 'demo' => true]);
}

requireCustomerCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) respond(['error' => 'اطلاعات پرداخت معتبر نیست.'], 422);

$orderId = filter_var($payload['order_id'] ?? null, FILTER_VALIDATE_INT);
$scenario = (string) ($payload['scenario'] ?? '');
$idempotencyKey = trim((string) ($payload['idempotency_key'] ?? ''));
if (!$orderId || $orderId < 1 ||
    !in_array($scenario, ['success', 'failure', 'cancel'], true) ||
    !preg_match('/^[a-zA-Z0-9-]{20,100}$/', $idempotencyKey)) {
    respond(['error' => 'شناسه سفارش، سناریو یا کلید درخواست معتبر نیست.'], 422);
}

try {
    $db->beginTransaction();

    // Verify ownership before looking up an idempotency key; otherwise a key
    // observed from another customer's request could disclose that payment.
    $lockOrder = $db->prepare(
        'SELECT id, order_number, total_amount_irr, status, reservation_expires_at
         FROM orders WHERE id = :id AND user_id = :user_id FOR UPDATE'
    );
    $lockOrder->execute(['id' => $orderId, 'user_id' => $customer['id']]);
    $order = $lockOrder->fetch();
    if (!$order) throw new DomainException('سفارش پیدا نشد.');

    $existingPayment = $db->prepare(
        'SELECT id, order_id, status, transaction_id, amount_irr, gateway_response
         FROM payments WHERE idempotency_key = :key LIMIT 1'
    );
    $existingPayment->execute(['key' => $idempotencyKey]);
    $existing = $existingPayment->fetch();
    if ($existing) {
        if ((int) $existing['order_id'] !== $orderId) {
            throw new DomainException('کلید این درخواست قبلاً برای سفارش دیگری استفاده شده است.');
        }
        $db->commit();
        respond([
            'success' => true,
            'replayed' => true,
            'payment' => [
                'status' => $existing['status'],
                'transaction_id' => $existing['transaction_id'],
                'amount_irr' => (int) $existing['amount_irr'],
                'gateway_response' => json_decode((string) $existing['gateway_response'], true),
            ],
        ]);
    }
    if ($order['status'] !== 'awaiting_payment' ||
        empty($order['reservation_expires_at']) ||
        strtotime((string) $order['reservation_expires_at']) <= time()) {
        throw new DomainException('مهلت پرداخت این سفارش تمام شده یا سفارش در وضعیت قابل پرداخت نیست.');
    }

    $status = $scenario === 'success' ? 'successful' : 'failed';
    $transactionId = 'DEMO-' . strtoupper(bin2hex(random_bytes(8)));
    $response = [
        'mode' => 'simulation',
        'scenario' => $scenario,
        'message' => match ($scenario) {
            'success' => 'پرداخت آزمایشی با موفقیت شبیه‌سازی شد.',
            'failure' => 'پرداخت آزمایشی ناموفق شبیه‌سازی شد.',
            default => 'کاربر پرداخت آزمایشی را لغو کرد.',
        },
        'simulated_at' => date(DATE_ATOM),
        'notice' => 'این تراکنش واقعی نیست و هیچ وجهی جابه‌جا نشده است.',
    ];

    $insert = $db->prepare(
        'INSERT INTO payments
         (order_id, payment_method, gateway_name, transaction_id, idempotency_key,
          amount_irr, status, gateway_response, paid_at)
         VALUES (:order_id, :method, :gateway, :transaction, :idempotency,
                 :amount, :status, :response, :paid_at)'
    );
    $insert->execute([
        'order_id' => $orderId,
        'method' => 'demo',
        'gateway' => 'درگاه آزمایشی روژین',
        'transaction' => $transactionId,
        'idempotency' => $idempotencyKey,
        'amount' => (int) $order['total_amount_irr'],
        'status' => $status,
        'response' => json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        'paid_at' => $status === 'successful' ? date('Y-m-d H:i:s') : null,
    ]);

    if ($status === 'successful') {
        $update = $db->prepare(
            "UPDATE orders SET status = 'paid', reservation_expires_at = NULL
             WHERE id = :id AND status = 'awaiting_payment'"
        );
        $update->execute(['id' => $orderId]);
        if ($update->rowCount() !== 1) {
            throw new DomainException('تغییر وضعیت سفارش انجام نشد؛ وضعیت آن را دوباره بررسی کنید.');
        }
    }

    $db->commit();
    respond([
        'success' => true,
        'demo' => true,
        'payment' => [
            'status' => $status,
            'transaction_id' => $transactionId,
            'amount_irr' => (int) $order['total_amount_irr'],
            'gateway_response' => $response,
        ],
        'order_status' => $status === 'successful' ? 'paid' : 'awaiting_payment',
    ], 201);
} catch (DomainException $error) {
    if ($db->inTransaction()) $db->rollBack();
    respond(['error' => $error->getMessage()], 409);
} catch (Throwable $error) {
    if ($db->inTransaction()) $db->rollBack();
    error_log((string) $error);
    respond(['error' => 'پرداخت آزمایشی انجام نشد.'], 500);
}
