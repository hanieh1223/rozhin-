<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/customer_auth.php';
require_once __DIR__ . '/../../../src/order_reservations.php';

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
            'SELECT id, order_number, total_amount_irr, status, reservation_expires_at, created_at
             FROM orders WHERE user_id = :user_id ORDER BY id DESC'
        );
        $statement->execute(['user_id' => $customer['id']]);
        respond(['data' => $statement->fetchAll()]);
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
    $lines = [];
    $selectProduct = $db->prepare(
        "SELECT id, sku, name, price_irr, weight_gram, karat, stock_quantity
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

        $unitPrice = (int) $product['price_irr'];
        if ($unitPrice < 1 || $unitPrice > intdiv(PHP_INT_MAX, $quantity)) {
            throw new DomainException('قیمت یکی از محصولات معتبر نیست.');
        }
        $lineTotal = $unitPrice * $quantity;
        if ($subtotal > PHP_INT_MAX - $lineTotal) {
            throw new DomainException('مبلغ سفارش خارج از محدوده مجاز است.');
        }
        $subtotal += $lineTotal;
        $lines[] = ['product' => $product, 'quantity' => $quantity, 'total' => $lineTotal];
    }

    $orderNumber = 'RZ' . date('ymd') . strtoupper(bin2hex(random_bytes(4)));
    $insertOrder = $db->prepare(
        "INSERT INTO orders
         (user_id, order_number, receiver_name, receiver_phone, shipping_address, postal_code,
          subtotal_irr, shipping_cost_irr, discount_irr, tax_irr, total_amount_irr, status, reservation_expires_at)
         VALUES (:user_id, :order_number, :name, :phone, :address, :postal,
                 :subtotal, 0, 0, 0, :total, 'awaiting_payment', DATE_ADD(NOW(), INTERVAL 30 MINUTE))"
    );
    $insertOrder->execute([
        'user_id' => $customer['id'],
        'order_number' => $orderNumber,
        'name' => $name,
        'phone' => $phone,
        'address' => $province . '، ' . $city . '، ' . $address,
        'postal' => $postal,
        'subtotal' => $subtotal,
        'total' => $subtotal,
    ]);
    $orderId = (int) $db->lastInsertId();

    $insertItem = $db->prepare(
        'INSERT INTO order_items
         (order_id, product_id, product_name, sku, gold_weight_gram, gold_purity,
          quantity, unit_price_irr, total_price_irr)
         VALUES (:order_id, :product_id, :name, :sku, :weight, :karat, :quantity, :price, :total)'
    );

    foreach ($lines as $line) {
        $product = $line['product'];
        $quantity = $line['quantity'];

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
        ]);
    }

    $db->commit();
    respond([
        'success' => true,
        'order' => [
            'id' => $orderId,
            'order_number' => $orderNumber,
            'total_amount_irr' => $subtotal,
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
