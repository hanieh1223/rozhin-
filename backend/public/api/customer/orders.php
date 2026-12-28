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
try {
    expireUnpaidOrders($db);
} catch (Throwable $error) {
    error_log((string) $error);
    respond(['error' => 'بررسی مهلت سفارش‌های قبلی انجام نشد.'], 503);
}

if ($method === 'GET') {
    try {
        $statement = $db->prepare(
            'SELECT id, order_number, total_amount_irr, status, reservation_expires_at,
                    shipping_method_name, shipping_tracking_code, shipped_at, delivered_at, created_at
             FROM orders WHERE user_id = :user_id ORDER BY id DESC LIMIT 50'
        );
        $statement->execute(['user_id' => $customer['id']]);
        $orders = $statement->fetchAll();

        if ($orders) {
            $orderIds = array_map('intval', array_column($orders, 'id'));
            $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
            $itemsQuery = $db->prepare(
                "SELECT order_id, product_name, sku, quantity, unit_price_irr, total_price_irr
                 FROM order_items
                 WHERE order_id IN ({$placeholders})
                 ORDER BY order_id DESC, id ASC"
            );
            $itemsQuery->execute($orderIds);
            $itemsByOrder = [];
            foreach ($itemsQuery->fetchAll() as $item) {
                $itemsByOrder[(int) $item['order_id']][] = $item;
            }
            foreach ($orders as &$order) {
                $order['items'] = $itemsByOrder[(int) $order['id']] ?? [];
            }
            unset($order);
        }

        respond(['data' => $orders]);
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(['error' => 'دریافت سفارش‌ها ناموفق بود.'], 500);
    }
}

requireCustomerCsrf();
$data = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($data) || !is_array($data['items'] ?? null) || count($data['items']) < 1 || count($data['items']) > 50) {
    respond(['error' => 'سبد خرید معتبر نیست.'], 422);
}

$name = trim((string) ($data['receiver_name'] ?? $customer['name']));
$phone = trim((string) ($data['receiver_phone'] ?? $customer['phone']));
$province = trim((string) ($data['province'] ?? ''));
$city = trim((string) ($data['city'] ?? ''));
$postal = trim((string) ($data['postal_code'] ?? ''));
$address = trim((string) ($data['shipping_address'] ?? ''));

if ($name === '' || strlen($name) > 180 ||
    !preg_match('/^\+?[0-9۰-۹٠-٩]{10,15}$/u', $phone) ||
    $province === '' || strlen($province) > 120 ||
    $city === '' || strlen($city) > 120 ||
    !preg_match('/^[0-9۰-۹٠-٩]{10}$/u', $postal) ||
    strlen($address) < 10 || strlen($address) > 3000) {
    respond(['error' => 'اطلاعات گیرنده و نشانی ارسال را کامل و صحیح وارد کنید.'], 422);
}

$normalizeDigits = static fn(string $value): string => strtr($value, [
    '۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9',
    '٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9',
]);
$phone = $normalizeDigits($phone);
$postal = $normalizeDigits($postal);

try {
    $db->beginTransaction();

    // Serialize checkout attempts for this customer to prevent concurrent unpaid-order hoarding.
    $lockCustomer = $db->prepare(
        "SELECT id FROM users WHERE id = :id AND role = 'customer' AND is_active = 1 FOR UPDATE"
    );
    $lockCustomer->execute(['id' => $customer['id']]);
    if (!$lockCustomer->fetch()) {
        throw new DomainException('حساب کاربری برای ثبت سفارش فعال نیست.');
    }

    $activeOrders = $db->prepare(
        "SELECT id FROM orders
         WHERE user_id = :user_id AND status = 'awaiting_payment'
           AND reservation_expires_at > NOW()
         ORDER BY id DESC LIMIT 3 FOR UPDATE"
    );
    $activeOrders->execute(['user_id' => $customer['id']]);
    if (count($activeOrders->fetchAll()) >= 3) {
        throw new DomainException('حداکثر سه سفارش پرداخت‌نشده می‌توانید هم‌زمان داشته باشید. ابتدا سفارش‌های قبلی را تعیین تکلیف کنید.');
    }

    $quantities = [];
    foreach ($data['items'] as $item) {
        if (!is_array($item)) {
            throw new DomainException('یکی از اقلام سبد خرید معتبر نیست.');
        }
        $productId = filter_var($item['product_id'] ?? null, FILTER_VALIDATE_INT);
        $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
        if (!$productId || $productId < 1 || !$quantity || $quantity < 1 || $quantity > 20) {
            throw new DomainException('تعداد یا شناسه یکی از محصولات معتبر نیست.');
        }
        $quantities[$productId] = ($quantities[$productId] ?? 0) + $quantity;
        if ($quantities[$productId] > 20) {
            throw new DomainException('تعداد یک محصول بیش از حد مجاز است.');
        }
    }

    ksort($quantities, SORT_NUMERIC);
    $subtotal = 0;
    $taxTotal = 0;
    $lines = [];
    $pricingSettings = getStoreSettings($db);
    $selectProduct = $db->prepare(
        "SELECT id, sku, name, price_irr, weight_gram, karat, gold_rate_irr_per_gram,
               labor_fee_irr, profit_percent, tax_percent, stock_quantity
         FROM products
         WHERE id = :id AND status = 'active' AND is_active = 1
         FOR UPDATE"
    );
    $reserveStock = $db->prepare(
        'UPDATE products SET stock_quantity = stock_quantity - :decrease_quantity
         WHERE id = :id AND stock_quantity >= :minimum_quantity'
    );
    $addMovement = $db->prepare(
        "INSERT INTO inventory_movements
         (product_id, movement_type, quantity_change, description, reference_type, reference_id)
         VALUES (:product_id, 'reservation', :quantity_change, :description, 'order', :reference_id)"
    );

    foreach ($quantities as $productId => $quantity) {
        $selectProduct->execute(['id' => $productId]);
        $product = $selectProduct->fetch();
        if (!$product) {
            throw new DomainException('یکی از محصولات دیگر برای فروش فعال نیست.');
        }
        if ((int) $product['stock_quantity'] < $quantity) {
            throw new DomainException('موجودی محصول «' . $product['name'] . '» کافی نیست.');
        }

        $calculation = calculateProductPrice($db, $product, $pricingSettings);
        $unitPrice = (int) $calculation['price_irr'];
        if ($unitPrice < 1 || $unitPrice > intdiv(PHP_INT_MAX, $quantity)) {
            throw new DomainException('قیمت یکی از محصولات معتبر نیست.');
        }
        $lineTotal = $unitPrice * $quantity;
        if ($subtotal > PHP_INT_MAX - $lineTotal) {
            throw new DomainException('مبلغ سفارش خارج از محدوده مجاز است.');
        }
        $subtotal += $lineTotal;
        $taxTotal += (int) $calculation['tax_irr'] * $quantity;
        if ($calculation['mode'] === 'formula') {
            $updatePrice = $db->prepare('UPDATE products SET price_irr = :price WHERE id = :id');
            $updatePrice->execute(['price' => $unitPrice, 'id' => $product['id']]);
        }
        $product['price_irr'] = $unitPrice;
        $lines[] = [
            'product' => $product,
            'quantity' => $quantity,
            'total' => $lineTotal,
            'calculation' => $calculation,
        ];
    }

    $shippingMethod = null;
    if (!array_key_exists('shipping_method_id', $data) || $data['shipping_method_id'] === null || $data['shipping_method_id'] === '') {
        // Keep a safe default only for older clients that do not send a method.
        $shippingMethod = $db->query(
            'SELECT id, name, fee_irr, free_shipping_threshold_irr
             FROM shipping_methods WHERE is_active = 1 ORDER BY sort_order, id LIMIT 1'
        )->fetch();
    } else {
        $shippingMethodId = filter_var($data['shipping_method_id'], FILTER_VALIDATE_INT);
        if ($shippingMethodId === false || $shippingMethodId < 1) {
            throw new DomainException('شناسه روش ارسال معتبر نیست.');
        }
        $selectShipping = $db->prepare(
            'SELECT id, name, fee_irr, free_shipping_threshold_irr
             FROM shipping_methods WHERE id = :id AND is_active = 1 LIMIT 1'
        );
        $selectShipping->execute(['id' => $shippingMethodId]);
        $shippingMethod = $selectShipping->fetch();
    }
    if (!$shippingMethod) {
        throw new DomainException('روش ارسال انتخاب‌شده معتبر نیست یا در دسترس نیست.');
    }
    $shippingCost = (int) $shippingMethod['fee_irr'];
    if ($shippingMethod['free_shipping_threshold_irr'] !== null &&
        $subtotal >= (int) $shippingMethod['free_shipping_threshold_irr']) {
        $shippingCost = 0;
    }
    if ($subtotal > PHP_INT_MAX - $shippingCost) {
        throw new DomainException('مبلغ کل سفارش خارج از محدوده مجاز است.');
    }
    $orderTotal = $subtotal + $shippingCost;

    $orderNumber = 'RZ' . date('ymd') . strtoupper(bin2hex(random_bytes(4)));
    $insertOrder = $db->prepare(
        "INSERT INTO orders
         (user_id, shipping_method_id, shipping_method_name, order_number, receiver_name, receiver_phone,
          shipping_address, postal_code, subtotal_irr, shipping_cost_irr, discount_irr, tax_irr,
          total_amount_irr, status, reservation_expires_at)
         VALUES (:user_id, :shipping_method_id, :shipping_method_name, :order_number, :name, :phone,
                 :address, :postal, :subtotal, :shipping_cost, 0, :tax, :total,
                 'awaiting_payment', DATE_ADD(NOW(), INTERVAL 30 MINUTE))"
    );
    $insertOrder->execute([
        'user_id' => $customer['id'],
        'shipping_method_id' => $shippingMethod['id'],
        'shipping_method_name' => $shippingMethod['name'],
        'order_number' => $orderNumber,
        'name' => $name,
        'phone' => $phone,
        'address' => $province . '، ' . $city . '، ' . $address,
        'postal' => $postal,
        'subtotal' => $subtotal,
        'shipping_cost' => $shippingCost,
        'tax' => $taxTotal,
        'total' => $orderTotal,
    ]);
    $orderId = (int) $db->lastInsertId();

    $insertItem = $db->prepare(
        'INSERT INTO order_items
         (order_id, product_id, product_name, sku, gold_weight_gram, gold_purity,
          quantity, unit_price_irr, total_price_irr, metal_value_irr, labor_fee_irr,
          profit_irr, tax_irr, pricing_snapshot)
         VALUES (:order_id, :product_id, :name, :sku, :weight, :karat, :quantity, :price,
                 :total, :metal, :labor, :profit, :tax, :snapshot)'
    );

    foreach ($lines as $line) {
        $product = $line['product'];
        $quantity = $line['quantity'];
        $calculation = $line['calculation'];

        $reserveStock->execute(['decrease_quantity' => $quantity, 'id' => $product['id'], 'minimum_quantity' => $quantity]);
        if ($reserveStock->rowCount() !== 1) {
            throw new DomainException('موجودی محصول در همین لحظه تغییر کرده است؛ سبد را دوباره بررسی کنید.');
        }

        $addMovement->execute([
            'product_id' => $product['id'],
            'quantity_change' => -$quantity,
            'description' => 'رزرو موجودی برای سفارش ' . $orderNumber,
            'reference_id' => $orderId,
        ]);

        $insertItem->execute([
            'order_id' => $orderId,
            'product_id' => $product['id'],
            'name' => $product['name'],
            'sku' => $product['sku'],
            'weight' => $product['weight_gram'],
            'karat' => $product['karat'],
            'quantity' => $quantity,
            'price' => $product['price_irr'],
            'total' => $line['total'],
            'metal' => $calculation['metal_value_irr'],
            'labor' => $calculation['labor_fee_irr'],
            'profit' => $calculation['profit_irr'],
            'tax' => $calculation['tax_irr'],
            'snapshot' => json_encode($calculation, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
    }

    $db->commit();
    respond([
        'success' => true,
        'order' => [
            'id' => $orderId,
            'order_number' => $orderNumber,
            'subtotal_irr' => $subtotal,
            'shipping_cost_irr' => $shippingCost,
            'total_amount_irr' => $orderTotal,
            'shipping_method_name' => $shippingMethod['name'],
            'status' => 'awaiting_payment',
        ],
    ], 201);
} catch (DomainException $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    respond(['error' => $error->getMessage()], 422);
} catch (Throwable $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    error_log((string) $error);
    respond(['error' => 'ثبت سفارش انجام نشد.'], 500);
}
