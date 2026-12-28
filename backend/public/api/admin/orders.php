<?php
declare(strict_types=1);
require_once __DIR__ . '/../../../src/admin_auth.php';
$method=$_SERVER['REQUEST_METHOD']??'GET';
if(!in_array($method,['GET','POST'],true)){header('Allow: GET, POST, OPTIONS');respond(['error'=>'Method not allowed.'],405);}
requireAdmin();
$db=database();
if($method==='GET'){
 try{
  $rows=$db->query("SELECT o.id,o.order_number,o.user_id,o.receiver_name,o.receiver_phone,o.shipping_address,o.postal_code,o.subtotal_irr,o.shipping_cost_irr,o.discount_irr,o.tax_irr,o.total_amount_irr,o.status,o.notes,o.created_at,u.full_name AS customer_name,u.email AS customer_email FROM orders o INNER JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC,o.id DESC")->fetchAll();
  respond(['data'=>$rows]);
 }catch(Throwable $error){error_log((string)$error);respond(['error'=>'دریافت سفارش‌ها ناموفق بود.'],500);}
}
requireAdminCsrf();
$payload=json_decode((string)file_get_contents('php://input'),true);
if(!is_array($payload))respond(['error'=>'اطلاعات ارسالی معتبر نیست.'],422);
$id=filter_var($payload['id']??null,FILTER_VALIDATE_INT);
$status=(string)($payload['status']??'');
$allowed=['pending','awaiting_payment','paid','processing','shipped','completed','cancelled','refunded'];
if(!$id||$id<1||!in_array($status,$allowed,true))respond(['error'=>'شناسه یا وضعیت سفارش معتبر نیست.'],422);
try{
 $check=$db->prepare('SELECT status FROM orders WHERE id=:id');$check->execute(['id'=>$id]);$current=$check->fetch();
 if(!$current)respond(['error'=>'سفارش پیدا نشد.'],404);
 if(in_array($current['status'],['refunded','cancelled'],true)&&$current['status']!==$status)respond(['error'=>'سفارش لغوشده یا مستردشده قابل تغییر نیست.'],409);
 if($status==='paid'||$status==='processing'||$status==='shipped'||$status==='completed'){
  $payment=$db->prepare("SELECT id FROM payments WHERE order_id=:id AND status='successful' LIMIT 1");$payment->execute(['id'=>$id]);
  if(!$payment->fetch())respond(['error'=>'بدون پرداخت موفق ثبت‌شده، سفارش را نمی‌توان پرداخت‌شده یا در حال ارسال کرد.'],409);
 }
 $statement=$db->prepare('UPDATE orders SET status=:status WHERE id=:id');$statement->execute(['status'=>$status,'id'=>$id]);
 respond(['success'=>true]);
}catch(Throwable $error){error_log((string)$error);respond(['error'=>'به‌روزرسانی سفارش ناموفق بود.'],500);}
