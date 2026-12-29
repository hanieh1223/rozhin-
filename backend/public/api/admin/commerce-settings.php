<?php
declare(strict_types=1);

require_once __DIR__ . '/../../../src/admin_auth.php';
require_once __DIR__ . '/../../../src/pricing.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}

requireAdmin();
$db = database();

if ($method === 'GET') {
    $settings = getStoreSettings($db);
    respond(['data' => [
        'gold_rate_18k_irr_per_gram' => (int) ($settings['gold_rate_18k_irr_per_gram'] ?? 0),
        'default_profit_percent' => (float) ($settings['default_profit_percent'] ?? 7),
        'default_tax_percent' => (float) ($settings['default_tax_percent'] ?? 10),
        'price_rounding_irr' => (int) ($settings['price_rounding_irr'] ?? 1000),
        'pricing_formula_version' => $settings['pricing_formula_version'] ?? 'educational-v1',
        'commerce_demo_mode' => ($settings['commerce_demo_mode'] ?? '1') === '1',
        'gold_rate_source_label' => $settings['gold_rate_source_label'] ?? 'نرخ آزمایشی پروژه دانشگاهی',
    ]]);
}

requireAdminCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) respond(['error' => 'اطلاعات تنظیمات معتبر نیست.'], 422);

$rate = filter_var($payload['gold_rate_18k_irr_per_gram'] ?? null, FILTER_VALIDATE_INT);
$profit = $payload['default_profit_percent'] ?? null;
$tax = $payload['default_tax_percent'] ?? null;
$rounding = filter_var($payload['price_rounding_irr'] ?? null, FILTER_VALIDATE_INT);
if ($rate === false || $rate < 1000 || $rate > 100000000000 ||
    !is_numeric($profit) || (float) $profit < 0 || (float) $profit > 100 ||
    !is_numeric($tax) || (float) $tax < 0 || (float) $tax > 100 ||
    $rounding === false || $rounding < 1 || $rounding > 100000000) {
    respond(['error' => 'نرخ، درصدها یا دقت گرد کردن خارج از محدوده مجاز است.'], 422);
}

$values = [
    'gold_rate_18k_irr_per_gram' => (string) $rate,
    'default_profit_percent' => (string) (float) $profit,
    'default_tax_percent' => (string) (float) $tax,
    'price_rounding_irr' => (string) $rounding,
    'gold_rate_source_label' => 'نرخ آزمایشی پروژه دانشگاهی',
    'commerce_demo_mode' => '1',
    'pricing_formula_version' => 'educational-v1',
];
try {
    $db->beginTransaction();
    $save = $db->prepare(
        'INSERT INTO store_settings (setting_key, setting_value, description)
         VALUES (:setting_key, :setting_value, :description)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), description = VALUES(description)'
    );
    foreach ($values as $key => $value) {
        $save->execute([
            'setting_key' => $key,
            'setting_value' => $value,
            'description' => 'تنظیم آزمایشی قابل مدیریت از پنل مدیر',
        ]);
    }

    $currentSettings = getStoreSettings($db);
    $formulaProducts = $db->query(
        "SELECT id, price_irr, weight_gram, karat, gold_rate_irr_per_gram,
                labor_fee_irr, profit_percent, tax_percent
         FROM products WHERE weight_gram IS NOT NULL AND weight_gram > 0
           AND karat IS NOT NULL AND karat > 0"
    )->fetchAll();
    $updateProductPrice = $db->prepare('UPDATE products SET price_irr = :price WHERE id = :id');
    foreach ($formulaProducts as $product) {
        $calculation = calculateProductPrice($db, $product, $currentSettings);
        $updateProductPrice->execute([
            'price' => $calculation['price_irr'],
            'id' => $product['id'],
        ]);
    }
    $db->commit();
    respond(['success' => true]);
} catch (Throwable $error) {
    if ($db->inTransaction()) $db->rollBack();
    error_log((string) $error);
    respond(['error' => 'ذخیره تنظیمات قیمت‌گذاری ناموفق بود.'], 500);
}
