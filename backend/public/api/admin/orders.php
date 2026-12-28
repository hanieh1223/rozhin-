<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/admin_auth.php';
require_once __DIR__ . '/../../../src/order_reservations.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireAdmin();
$db = database();
try {
    expireUnpaidOrders($db);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'بررسی مهلت سفارش‌های پرداخت‌نشده انجام نشد.'], 503);
}

if ($method === 'GET') {
    try {
        $rows = $db->query(
            "SELECT o.id, o.order_number, o.user_id, o.receiver_name, o.receiver_phone,
                    o.shipping_address, o.postal_code, o.subtotal_irr, o.shipping_cost_irr,
                    o.discount_irr, o.tax_irr, o.total_amount_irr, o.status, o.notes,
                    o.reservation_expires_at, o.shipping_method_name, o.shipping_tracking_code, o.shipped_at, o.delivered_at,
                    o.created_at, u.full_name AS customer_name, u.email AS customer_email
             FROM orders o
             INNER JOIN users u ON u.id = o.user_id
             ORDER BY o.created_at DESC, o.id DESC"
        )->fetchAll();

        if ($rows) {
            $orderIds = array_map('intval', array_column($rows, 'id'));
            $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
            $itemsQuery = $db->prepare(
                "SELECT order_id, product_name, sku, quantity, unit_price_irr, total_price_irr
                 FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY order_id DESC, id ASC"
            );
            $itemsQuery->execute($orderIds);
            $itemsByOrder = [];
            foreach ($itemsQuery->fetchAll() as $item) {
                $itemsByOrder[(int) $item['order_id']][] = $item;
            }
            foreach ($rows as &$row) {
                $row['items'] = $itemsByOrder[(int) $row['id']] ?? [];
            }
            unset($row);

            $paymentsQuery = $db->prepare(
                "SELECT order_id, payment_method, gateway_name, transaction_id, amount_irr,
                        status, paid_at, created_at
                 FROM payments WHERE order_id IN ({$placeholders})
                 ORDER BY order_id DESC, id DESC"
            );
            $paymentsQuery->execute($orderIds);
            $paymentsByOrder = [];
            foreach ($paymentsQuery->fetchAll() as $payment) {
                $paymentOrderId = (int) $payment['order_id'];
                if (!isset($paymentsByOrder[$paymentOrderId])) {
                    $paymentsByOrder[$paymentOrderId] = $payment;
                }
            }
            foreach ($rows as &$row) {
                $row['last_payment'] = $paymentsByOrder[(int) $row['id']] ?? null;
            }
            unset($row);
        }
        respond(['data' => $rows]);
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(['error' => 'دریافت سفارش‌ها ناموفق بود.'], 500);
    }
}

requireAdminCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) {
    respond(['error' => 'اطلاعات ارسالی معتبر نیست.'], 422);
}

$id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT);
$status = (string) ($payload['status'] ?? '');
$allowed = ['pending', 'awaiting_payment', 'paid', 'processing', 'shipped', 'completed', 'cancelled'];
if (!$id || $id < 1 || !in_array($status, $allowed, true)) {
    respond(['error' => 'شناسه یا وضعیت سفارش معتبر نیست.'], 422);
}

try {
    $db->beginTransaction();

    $lockOrder = $db->prepare('SELECT id, order_number, status, reservation_expires_at FROM orders WHERE id = :id FOR UPDATE');
    $lockOrder->execute(['id' => $id]);
    $order = $lockOrder->fetch();
    if (!$order) {
        $db->rollBack();
        respond(['error' => 'سفارش پیدا نشد.'], 404);
    }

    $currentStatus = (string) $order['status'];
    if ($currentStatus === $status) {
        $db->commit();
        respond(['success' => true, 'unchanged' => true]);
    }
    if (in_array($currentStatus, ['cancelled', 'refunded'], true)) {
        throw new DomainException('سفارش لغوشده یا مستردشده قابل تغییر نیست.');
    }

    $transitions = [
        'pending' => ['cancelled'],
        'awaiting_payment' => ['cancelled'],
        'paid' => ['processing'],
        'processing' => ['shipped'],
        'shipped' => ['completed'],
        'completed' => [],
    ];
    if (!in_array($status, $transitions[$currentStatus] ?? [], true)) {
        throw new DomainException('تغییر وضعیت انتخاب‌شده با مرحله فعلی سفارش سازگار نیست.');
    }

    if ($status === 'cancelled') {
        $successfulPayment = $db->prepare("SELECT id FROM payments WHERE order_id = :id AND status = 'successful' LIMIT 1");
        $successfulPayment->execute(['id' => $id]);
        if ($successfulPayment->fetch()) {
            throw new DomainException('این سفارش پرداخت موفق دارد؛ لغو آن فقط پس از پیاده‌سازی و ثبت بازپرداخت واقعی مجاز است.');
        }
    }

    if ($status === 'cancelled' && $currentStatus === 'awaiting_payment') {
        $items = $db->prepare(
            'SELECT product_id, SUM(quantity) AS quantity
             FROM order_items WHERE order_id = :order_id AND product_id IS NOT NULL
             GROUP BY product_id'
        );
        $items->execute(['order_id' => $id]);
        $releaseStock = $db->prepare('UPDATE products SET stock_quantity = stock_quantity + :quantity WHERE id = :id');
        $movement = $db->prepare(
            "INSERT INTO inventory_movements
             (product_id, movement_type, quantity_change, description, reference_type, reference_id)
             VALUES (:product_id, 'release', :quantity_change, :description, 'order', :reference_id)"
        );

        foreach ($items->fetchAll() as $item) {
            $quantity = (int) $item['quantity'];
            $productId = (int) $item['product_id'];
            $releaseStock->execute(['quantity' => $quantity, 'id' => $productId]);
            $movement->execute([
                'product_id' => $productId,
                'quantity_change' => $quantity,
                'description' => 'آزادسازی رزرو سفارش ' . $order['order_number'],
                'reference_id' => $id,
            ]);
        }
    }

    if (in_array($status, ['paid', 'processing', 'shipped', 'completed'], true)) {
        $payment = $db->prepare(
            "SELECT id FROM payments WHERE order_id = :id AND status = 'successful' LIMIT 1"
        );
        $payment->execute(['id' => $id]);
        if (!$payment->fetch()) {
            throw new DomainException('بدون پرداخت موفق ثبت‌شده، سفارش را نمی‌توان پرداخت‌شده یا در حال ارسال کرد.');
        }
    }

    if ($status === 'shipped') {
        $trackingCode = 'RZ' . date('ymd') . strtoupper(bin2hex(random_bytes(4)));
        $update = $db->prepare(
            'UPDATE orders SET status = :status, shipping_tracking_code = :tracking_code, shipped_at = NOW()
             WHERE id = :id'
        );
        $update->execute(['status' => $status, 'tracking_code' => $trackingCode, 'id' => $id]);
    } elseif ($status === 'completed') {
        $update = $db->prepare(
            'UPDATE orders SET status = :status, delivered_at = COALESCE(delivered_at, NOW())
             WHERE id = :id'
        );
        $update->execute(['status' => $status, 'id' => $id]);
    } else {
        $update = $db->prepare('UPDATE orders SET status = :status WHERE id = :id');
        $update->execute(['status' => $status, 'id' => $id]);
    }
    $db->commit();
    respond(['success' => true]);
} catch (DomainException $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    respond(['error' => $error->getMessage()], 409);
} catch (Throwable $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log((string) $error);
    respond(['error' => 'به‌روزرسانی سفارش ناموفق بود.'], 500);
}
