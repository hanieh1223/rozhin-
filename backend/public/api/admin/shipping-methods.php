<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' && ($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
requireAdmin();
$db = database();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    try {
        $rows = $db->query('SELECT * FROM shipping_methods ORDER BY sort_order, id')->fetchAll();
        respond(['data' => $rows]);
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(['error' => 'دریافت روش‌های ارسال ناموفق بود.'], 500);
    }
}

requireAdminCsrf();
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload)) respond(['error' => 'اطلاعات روش ارسال معتبر نیست.'], 422);
$action = (string) ($payload['action'] ?? 'save');
$id = null;
if (array_key_exists('id', $payload)) {
    $id = filter_var($payload['id'], FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) {
        respond(['error' => 'شناسه روش ارسال معتبر نیست.'], 422);
    }
}

if ($action === 'archive') {
    if (!$id || $id < 1) respond(['error' => 'شناسه روش ارسال معتبر نیست.'], 422);
    $statement = $db->prepare('UPDATE shipping_methods SET is_active = 0 WHERE id = :id');
    $statement->execute(['id' => $id]);
    if ($statement->rowCount() === 0) respond(['error' => 'روش ارسال پیدا نشد یا تغییری نداشت.'], 404);
    respond(['success' => true]);
}

$code = trim((string) ($payload['code'] ?? ''));
$name = trim((string) ($payload['name'] ?? ''));
$description = trim((string) ($payload['description'] ?? ''));
$fee = filter_var($payload['fee_irr'] ?? null, FILTER_VALIDATE_INT);
$thresholdRaw = $payload['free_shipping_threshold_irr'] ?? null;
$threshold = ($thresholdRaw === '' || $thresholdRaw === null) ? null : filter_var($thresholdRaw, FILTER_VALIDATE_INT);
$minDays = filter_var($payload['min_delivery_days'] ?? 1, FILTER_VALIDATE_INT);
$maxDays = filter_var($payload['max_delivery_days'] ?? 3, FILTER_VALIDATE_INT);
$sort = filter_var($payload['sort_order'] ?? 0, FILTER_VALIDATE_INT);
$active = !empty($payload['is_active']) ? 1 : 0;

if (!preg_match('/^[a-z0-9-]{2,60}$/', $code) || $name === '' || strlen($name) > 160 ||
    strlen($description) > 500 || $fee === false || $fee < 0 ||
    ($threshold !== null && ($threshold === false || $threshold < 0)) ||
    $minDays === false || $maxDays === false || $minDays < 0 || $maxDays < $minDays ||
    $maxDays > 60 || $sort === false) {
    respond(['error' => 'نام، کد، هزینه یا بازه زمانی ارسال معتبر نیست.'], 422);
}
try {
    if ($id) {
        $save = $db->prepare(
            'UPDATE shipping_methods SET code=:code, name=:name, description=:description,
             fee_irr=:fee, free_shipping_threshold_irr=:threshold, min_delivery_days=:min_days,
             max_delivery_days=:max_days, sort_order=:sort_order, is_active=:active WHERE id=:id'
        );
        $save->execute([
            'code'=>$code,'name'=>$name,'description'=>$description ?: null,'fee'=>$fee,
            'threshold'=>$threshold,'min_days'=>$minDays,'max_days'=>$maxDays,
            'sort_order'=>$sort,'active'=>$active,'id'=>$id,
        ]);
        if ($save->rowCount() === 0) {
            $exists = $db->prepare('SELECT id FROM shipping_methods WHERE id = :id LIMIT 1');
            $exists->execute(['id' => $id]);
            if (!$exists->fetch()) {
                respond(['error' => 'روش ارسال پیدا نشد.'], 404);
            }
        }
        respond(['success'=>true,'id'=>$id]);
    }
    $save = $db->prepare(
        'INSERT INTO shipping_methods
         (code,name,description,fee_irr,free_shipping_threshold_irr,min_delivery_days,max_delivery_days,sort_order,is_active)
         VALUES (:code,:name,:description,:fee,:threshold,:min_days,:max_days,:sort_order,:active)'
    );
    $save->execute([
        'code'=>$code,'name'=>$name,'description'=>$description ?: null,'fee'=>$fee,
        'threshold'=>$threshold,'min_days'=>$minDays,'max_days'=>$maxDays,
        'sort_order'=>$sort,'active'=>$active,
    ]);
    respond(['success'=>true,'id'=>(int)$db->lastInsertId()],201);
} catch (PDOException $error) {
    if ((string)$error->getCode() === '23000') respond(['error'=>'کد روش ارسال تکراری است.'],409);
    error_log((string)$error);
    respond(['error'=>'ذخیره روش ارسال ناموفق بود.'],500);
}
