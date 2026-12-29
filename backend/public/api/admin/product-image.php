<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Allow: POST, OPTIONS');
    respond(['error' => 'Method not allowed.'], 405);
}
requireAdmin();
requireAdminCsrf();

$productId = filter_var($_POST['product_id'] ?? null, FILTER_VALIDATE_INT);
$file = $_FILES['image'] ?? null;
if (!$productId || $productId < 1 || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    respond(['error' => 'محصول یا فایل تصویر معتبر نیست.'], 422);
}
if ((int)($file['size'] ?? 0) < 1 || (int)$file['size'] > 5 * 1024 * 1024 || !is_uploaded_file((string)$file['tmp_name'])) {
    respond(['error' => 'حجم تصویر باید حداکثر ۵ مگابایت باشد.'], 422);
}

$info = @getimagesize((string)$file['tmp_name']);
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file((string)$file['tmp_name']);
$extensions = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];
if (!$info || !isset($extensions[$mime]) || (int)$info[0] > 6000 || (int)$info[1] > 6000) {
    respond(['error' => 'فقط تصویر معتبر JPG، PNG یا WebP تا ابعاد ۶۰۰۰ پیکسل مجاز است.'], 422);
}

try {
    $db = database();
    $check = $db->prepare('SELECT id FROM products WHERE id = :id LIMIT 1');
    $check->execute(['id'=>$productId]);
    if (!$check->fetch()) respond(['error'=>'محصول پیدا نشد.'],404);

    $directory = dirname(__DIR__, 2) . '/uploads/products';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new RuntimeException('Unable to create product image directory.');
    }
    $filename = bin2hex(random_bytes(20)) . '.' . $extensions[$mime];
    $destination = $directory . '/' . $filename;
    if (!move_uploaded_file((string)$file['tmp_name'], $destination)) {
        throw new RuntimeException('Unable to move uploaded product image.');
    }

    $relativePath = 'uploads/products/' . $filename;
    $db->beginTransaction();
    $db->prepare('UPDATE product_images SET is_main = 0 WHERE product_id = :id')->execute(['id'=>$productId]);
    $insert = $db->prepare('INSERT INTO product_images (product_id, image_url, alt_text, is_main, sort_order) VALUES (:id,:url,:alt,1,0)');
    $insert->execute(['id'=>$productId,'url'=>$relativePath,'alt'=>'تصویر محصول روژین']);
    $db->prepare('UPDATE products SET image_path = :path WHERE id = :id')->execute(['path'=>$relativePath,'id'=>$productId]);
    $db->commit();
    respond(['success'=>true,'image_path'=>$relativePath]);
} catch (Throwable $error) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) $db->rollBack();
    if (isset($destination) && is_file($destination)) @unlink($destination);
    error_log((string)$error);
    respond(['error'=>'بارگذاری تصویر انجام نشد.'],500);
}
