<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') { header('Allow: GET, OPTIONS'); respond(['error'=>'Method not allowed.'],405); }
$key=trim(setting('TALASANJ_API_KEY'));
$url='https://talasanj.info/api/v1/prices?unit=toman';
$headers=['Accept: application/json','X-Client-Name: Rozhin Jewelry Store','X-Client-Url: '.(trim(setting('ROZHIN_PUBLIC_URL')) ?: 'http://localhost')];
if($key!=='')$headers[]='Authorization: Bearer '.$key;
if(!function_exists('curl_init'))respond(['error'=>'افزونه cURL در PHP فعال نیست.'],503);
$ch=curl_init($url);
curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_HTTPHEADER=>$headers,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>10,CURLOPT_FOLLOWLOCATION=>false]);
$body=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_HTTP_CODE);$curlError=curl_error($ch);curl_close($ch);
if($body===false||$status!==200){error_log('Talasanj provider error: '.$status.' '.$curlError);respond(['error'=>'دریافت نرخ لحظه‌ای طلا موقتاً ممکن نیست.'],503);}
$data=json_decode((string)$body,true);
$price=$data['prices']['gram18']['price']??null;$updated=$data['updated_at']??null;
if(!is_numeric($price)||(float)$price<=0||!is_string($updated)||strtotime($updated)===false){respond(['error'=>'پاسخ منبع نرخ طلا معتبر نیست.'],502);}
$age=time()-strtotime($updated);
if($age>1800||$age< -300)respond(['error'=>'زمان آخرین نرخ دریافتی معتبر نیست؛ قیمت برای فروش استفاده نمی‌شود.'],503);
respond(['data'=>['symbol'=>'gram18','price_toman'=>(int)$price,'price_irr'=>(int)$price*10,'updated_at'=>$updated,'market_open'=>$data['market_open']??null,'source_name'=>'طلاسنج','source_url'=>'https://talasanj.info','source_label'=>'قیمت‌ها از طلاسنج','change_pct'=>$data['prices']['gram18']['change_pct']??null]]);
