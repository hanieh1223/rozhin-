<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
requireAdmin();
$db = database();

if ($method === 'GET') {
    try {
        $rows = $db->query('SELECT id, parent_id, slug, name, description, is_active, sort_order FROM categories ORDER BY sort_order ASC, id ASC')->fetchAll();
        respond(['data' => $rows]);
    } catch (Throwable $error) {
        error_log((string)$error);
        respond(['error'=>'دریافت دسته‌بندی‌ها ناموفق بود.'],500);
    }
}

requireAdminCsrf();
$payload = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($payload)) respond(['error'=>'اطلاعات ارسالی معتبر نیست.'],422);
$action = (string)($payload['action'] ?? '');
$id = null;
if (array_key_exists('id',$payload)) {
    $id = filter_var($payload['id'], FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) respond(['error'=>'شناسه دسته‌بندی معتبر نیست.'],422);
}
try {
    if ($action === 'archive') {
        if (!$id) respond(['error'=>'شناسه دسته‌بندی الزامی است.'],422);
        $check = $db->prepare('SELECT COUNT(*) FROM products WHERE category_id=:id AND is_active=1');
        $check->execute(['id'=>$id]);
        if ((int)$check->fetchColumn() > 0) respond(['error'=>'ابتدا محصولات فعال این دسته را به دسته دیگری منتقل یا غیرفعال کنید.'],409);
        $children = $db->prepare('SELECT COUNT(*) FROM categories WHERE parent_id=:id AND is_active=1');
        $children->execute(['id'=>$id]);
        if ((int)$children->fetchColumn() > 0) respond(['error'=>'ابتدا دسته‌های فرزند فعال را غیرفعال یا به والد دیگری منتقل کنید.'],409);
        $statement=$db->prepare('UPDATE categories SET is_active=0 WHERE id=:id');
        $statement->execute(['id'=>$id]);
        if ($statement->rowCount()===0) respond(['error'=>'دسته‌بندی پیدا نشد یا قبلاً غیرفعال شده است.'],404);
        respond(['success'=>true]);
    }
    $name=trim((string)($payload['name']??''));
    $slug=trim((string)($payload['slug']??''));
    $description=trim((string)($payload['description']??''));
    $sortOrder=filter_var($payload['sort_order']??0,FILTER_VALIDATE_INT);
    $parentId=($payload['parent_id']??'')===''?null:filter_var($payload['parent_id'],FILTER_VALIDATE_INT);
    $active=!empty($payload['is_active'])?1:0;
    if ($name===''||strlen($name)>160||$slug===''||strlen($slug)>120||!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/',$slug)||$sortOrder===false||$sortOrder<0||strlen($description)>5000) {
        respond(['error'=>'نام، نشانی انگلیسی، ترتیب و توضیحات دسته‌بندی را بررسی کنید.'],422);
    }
    if ($parentId!==null && ($parentId===false||$parentId<1||($id!==null&&(int)$parentId===$id))) respond(['error'=>'دسته والد معتبر نیست.'],422);
    if ($parentId!==null) {
        $parentQuery=$db->prepare('SELECT id,parent_id FROM categories WHERE id=:id AND is_active=1');
        $ancestorId=(int)$parentId;
        $visited=[];
        while ($ancestorId>0) {
            if ($id!==null && $ancestorId===(int)$id) {
                respond(['error'=>'انتخاب این دسته به‌عنوان والد باعث ایجاد چرخه در ساختار دسته‌بندی می‌شود.'],422);
            }
            if (isset($visited[$ancestorId])) {
                respond(['error'=>'ساختار والدهای دسته‌بندی معتبر نیست.'],409);
            }
            $visited[$ancestorId]=true;
            $parentQuery->execute(['id'=>$ancestorId]);
            $ancestor=$parentQuery->fetch();
            if (!$ancestor) respond(['error'=>'دسته والد فعال پیدا نشد.'],422);
            $ancestorId=$ancestor['parent_id']===null?0:(int)$ancestor['parent_id'];
        }
    }
    if ($id) {
        if ($active === 0) {
            $activeProducts = $db->prepare('SELECT COUNT(*) FROM products WHERE category_id=:id AND is_active=1');
            $activeProducts->execute(['id'=>$id]);
            $activeChildren = $db->prepare('SELECT COUNT(*) FROM categories WHERE parent_id=:id AND is_active=1');
            $activeChildren->execute(['id'=>$id]);
            if ((int)$activeProducts->fetchColumn() > 0 || (int)$activeChildren->fetchColumn() > 0) {
                respond(['error'=>'برای غیرفعال‌سازی، ابتدا محصولات و دسته‌های فرزند فعال را تعیین تکلیف کنید.'],409);
            }
        }
        $statement=$db->prepare('UPDATE categories SET parent_id=:parent_id,slug=:slug,name=:name,description=:description,is_active=:active,sort_order=:sort_order WHERE id=:id');
        $statement->execute(['parent_id'=>$parentId,'slug'=>$slug,'name'=>$name,'description'=>$description!==''?$description:null,'active'=>$active,'sort_order'=>$sortOrder,'id'=>$id]);
        $exists=$db->prepare('SELECT id FROM categories WHERE id=:id');$exists->execute(['id'=>$id]);
        if (!$exists->fetch()) respond(['error'=>'دسته‌بندی پیدا نشد.'],404);
        respond(['success'=>true,'id'=>$id]);
    }
    $statement=$db->prepare('INSERT INTO categories(parent_id,slug,name,description,is_active,sort_order) VALUES(:parent_id,:slug,:name,:description,:active,:sort_order)');
    $statement->execute(['parent_id'=>$parentId,'slug'=>$slug,'name'=>$name,'description'=>$description!==''?$description:null,'active'=>$active,'sort_order'=>$sortOrder]);
    respond(['success'=>true,'id'=>(int)$db->lastInsertId()],201);
} catch (PDOException $error) {
    if ((string)$error->getCode()==='23000') respond(['error'=>'این نشانی یا ارتباط دسته‌بندی تکراری یا نامعتبر است.'],409);
    error_log((string)$error);respond(['error'=>'ذخیره دسته‌بندی ناموفق بود.'],500);
} catch (Throwable $error) {
    error_log((string)$error);respond(['error'=>'ذخیره دسته‌بندی ناموفق بود.'],500);
}
