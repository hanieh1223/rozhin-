<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';
require_once __DIR__ . '/../../../src/pricing.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

$admin = requireAdmin();
$db = database();

if ($method === 'GET') {
    try {
        $statement = $db->query(
            "SELECT p.id, p.category_id, p.sku, p.slug, p.name, p.description, p.price_irr,
                    p.weight_gram, p.karat, p.gold_rate_irr_per_gram, p.labor_fee_irr,
                    p.profit_percent, p.tax_percent, p.image_path, p.stock_quantity,
                    p.status, p.is_active, p.is_featured, c.name AS category_name
             FROM products p INNER JOIN categories c ON c.id = p.category_id
             ORDER BY p.updated_at DESC, p.id DESC"
        );
        respond(['data' => $statement->fetchAll()]);
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(['error' => 'دریافت محصولات امکان‌پذیر نیست.'], 500);
    }
}

requireAdminCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) {
    respond(['error' => 'اطلاعات ارسالی معتبر نیست.'], 422);
}

$action = (string) ($payload['action'] ?? '');
if ($action === 'delete') {
    $id = filter_var($payload['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id || $id < 1) respond(['error' => 'شناسه محصول معتبر نیست.'], 422);
    try {
        $statement = $db->prepare("UPDATE products SET status = 'archived', is_active = 0, is_featured = 0 WHERE id = :id");
        $statement->execute(['id' => $id]);
        if ($statement->rowCount() === 0) respond(['error' => 'محصول پیدا نشد یا تغییری نداشت.'], 404);
        respond(['success' => true]);
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(['error' => 'حذف محصول امکان‌پذیر نیست.'], 500);
    }
}

$id = null;
if (array_key_exists('id', $payload)) {
    $id = filter_var($payload['id'], FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) respond(['error' => 'شناسه محصول معتبر نیست.'], 422);
}
$name = trim((string) ($payload['name'] ?? ''));
$sku = trim((string) ($payload['sku'] ?? ''));
$slug = trim((string) ($payload['slug'] ?? ''));
$categoryId = filter_var($payload['category_id'] ?? null, FILTER_VALIDATE_INT);
$description = trim((string) ($payload['description'] ?? ''));
$manualPrice = filter_var($payload['price_irr'] ?? null, FILTER_VALIDATE_INT);
$price = ($manualPrice === false || $manualPrice === null) ? 0 : (int) $manualPrice;
$stock = filter_var($payload['stock_quantity'] ?? 0, FILTER_VALIDATE_INT);
$weight = $payload['weight_gram'] ?? null;
$karat = $payload['karat'] ?? null;
$labor = $payload['labor_fee_irr'] ?? null;
$rate = $payload['gold_rate_irr_per_gram'] ?? null;
$profit = $payload['profit_percent'] ?? null;
$tax = $payload['tax_percent'] ?? null;
$status = (string) ($payload['status'] ?? 'draft');
$isFeatured = !empty($payload['is_featured']) ? 1 : 0;
if (strlen($description) > 20000) respond(['error' => 'توضیحات محصول بیش از حد طولانی است.'], 422);

if ($name === '' || strlen($name) > 220 || $sku === '' || strlen($sku) > 100 ||
    $slug === '' || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) ||
    !$categoryId || $price < 0 || $stock === false || $stock < 0 ||
    !in_array($status, ['draft', 'active', 'archived'], true) || ($status === 'active' && $price < 1 && (!is_numeric($weight) || (float)$weight <= 0 || !is_numeric($karat) || (float)$karat <= 0))) {
    respond(['error' => 'نام، کد، شناسه دسته، نشانی انگلیسی، قیمت و موجودی را بررسی کنید.'], 422);
}
foreach (['weight' => $weight, 'karat' => $karat, 'labor' => $labor, 'rate' => $rate, 'profit' => $profit, 'tax' => $tax] as $field => $value) {
    if ($value !== null && $value !== '' && (!is_numeric($value) || (float) $value < 0)) {
        respond(['error' => 'یکی از مقادیر عددی معتبر نیست.'], 422);
    }
}
$weight = ($weight === '' || $weight === null) ? null : (float) $weight;
$karat = ($karat === '' || $karat === null) ? null : (float) $karat;
$labor = ($labor === '' || $labor === null) ? null : (int) $labor;
$rate = ($rate === '' || $rate === null) ? null : (int) $rate;
$profit = ($profit === '' || $profit === null) ? null : (float) $profit;
$tax = ($tax === '' || $tax === null) ? null : (float) $tax;
$isActive = $status === 'active' ? 1 : 0;

try {
    $priceCalculation = calculateProductPrice($db, [
        'price_irr' => $price,
        'weight_gram' => $weight,
        'karat' => $karat,
        'gold_rate_irr_per_gram' => $rate,
        'labor_fee_irr' => $labor,
        'profit_percent' => $profit,
        'tax_percent' => $tax,
    ]);
    $price = (int) $priceCalculation['price_irr'];
    if ($status === 'active' && $price < 1) {
        respond(['error' => 'قیمت محاسبه‌شده محصول باید بیشتر از صفر باشد.'], 422);
    }
} catch (DomainException $error) {
    respond(['error' => $error->getMessage()], 422);
}

try {
    $categoryCheck = $db->prepare('SELECT id FROM categories WHERE id = :id AND is_active = 1');
    $categoryCheck->execute(['id' => $categoryId]);
    if (!$categoryCheck->fetch()) respond(['error' => 'دسته‌بندی انتخاب‌شده معتبر یا فعال نیست.'], 422);

    if ($id) {
        $db->beginTransaction();
        $current = $db->prepare('SELECT stock_quantity FROM products WHERE id = :id FOR UPDATE');
        $current->execute(['id' => $id]);
        $existingProduct = $current->fetch();
        if (!$existingProduct) {
            $db->rollBack();
            respond(['error' => 'محصول پیدا نشد.'], 404);
        }
        $previousStock = (int) $existingProduct['stock_quantity'];

        $statement = $db->prepare(
            "UPDATE products SET category_id=:category_id, sku=:sku, slug=:slug, name=:name,
             description=:description, price_irr=:price, weight_gram=:weight, karat=:karat,
             gold_rate_irr_per_gram=:rate, labor_fee_irr=:labor, profit_percent=:profit,
             tax_percent=:tax, stock_quantity=:stock, status=:status, is_active=:active,
             is_featured=:featured WHERE id=:id"
        );
        $statement->execute([
            'category_id'=>$categoryId,'sku'=>$sku,'slug'=>$slug,'name'=>$name,
            'description'=>$description !== '' ? $description : null,'price'=>$price,
            'weight'=>$weight,'karat'=>$karat,'rate'=>$rate,'labor'=>$labor,
            'profit'=>$profit,'tax'=>$tax,'stock'=>$stock,'status'=>$status,
            'active'=>$isActive,'featured'=>$isFeatured,'id'=>$id
        ]);

        $stockDelta = $stock - $previousStock;
        if ($stockDelta !== 0) {
            $movement = $db->prepare(
                "INSERT INTO inventory_movements
                 (product_id, movement_type, quantity_change, description, reference_type, reference_id)
                 VALUES (:product_id, 'adjustment', :quantity_change, :description, 'admin_stock_adjustment', :reference_id)"
            );
            $movement->execute([
                'product_id' => $id,
                'quantity_change' => $stockDelta,
                'description' => 'اصلاح موجودی از پنل مدیریت',
                'reference_id' => $admin['id'],
            ]);
        }
        $db->commit();
        respond(['success'=>true,'id'=>$id]);
    }

    $db->beginTransaction();
    $statement = $db->prepare(
        "INSERT INTO products (category_id, sku, slug, name, description, price_irr, weight_gram,
         karat, gold_rate_irr_per_gram, labor_fee_irr, profit_percent, tax_percent,
         stock_quantity, status, is_active, is_featured)
         VALUES (:category_id,:sku,:slug,:name,:description,:price,:weight,:karat,:rate,:labor,
         :profit,:tax,:stock,:status,:active,:featured)"
    );
    $statement->execute([
        'category_id'=>$categoryId,'sku'=>$sku,'slug'=>$slug,'name'=>$name,
        'description'=>$description !== '' ? $description : null,'price'=>$price,
        'weight'=>$weight,'karat'=>$karat,'rate'=>$rate,'labor'=>$labor,
        'profit'=>$profit,'tax'=>$tax,'stock'=>$stock,'status'=>$status,
        'active'=>$isActive,'featured'=>$isFeatured
    ]);
    $newProductId = (int) $db->lastInsertId();
    if ($stock > 0) {
        $movement = $db->prepare(
            "INSERT INTO inventory_movements
             (product_id, movement_type, quantity_change, description, reference_type, reference_id)
             VALUES (:product_id, 'in', :quantity_change, :description, 'product_initial_stock', :reference_id)"
        );
        $movement->execute([
            'product_id' => $newProductId,
            'quantity_change' => $stock,
            'description' => 'ثبت موجودی اولیه محصول',
            'reference_id' => $admin['id'],
        ]);
    }
    $db->commit();
    respond(['success'=>true,'id'=>$newProductId],201);

} catch (PDOException $error) {
    if ($db->inTransaction()) $db->rollBack();
    if ((string)$error->getCode() === '23000') respond(['error'=>'کد محصول یا نشانی آن تکراری است.'],409);
    error_log((string)$error);
    respond(['error'=>'ذخیره محصول امکان‌پذیر نیست.'],500);
} catch (Throwable $error) {
    if ($db->inTransaction()) $db->rollBack();
    error_log((string)$error);
    respond(['error'=>'ذخیره محصول امکان‌پذیر نیست.'],500);
}
