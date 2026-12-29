<?php
declare(strict_types=1);
require_once __DIR__ . '/../../src/bootstrap.php';
require_once __DIR__ . '/../../src/pricing.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') { header('Allow: GET, OPTIONS'); respond(['error'=>'Method not allowed.'],405); }
$demoSettings = getStoreSettings(database());
if (($demoSettings['commerce_demo_mode'] ?? '1') === '1') {
    $demoRate = (int) ($demoSettings['gold_rate_18k_irr_per_gram'] ?? 0);
    if ($demoRate < 1) respond(['error' => 'نرخ آزمایشی طلا در تنظیمات مدیر ثبت نشده است.'], 503);
    $rateTimestamp = database()->query(
        "SELECT updated_at FROM store_settings WHERE setting_key = 'gold_rate_18k_irr_per_gram' LIMIT 1"
    )->fetchColumn();
    $updatedAt = $rateTimestamp ? date(DATE_ATOM, strtotime((string) $rateTimestamp)) : date(DATE_ATOM);
    respond(['data' => [
        'symbol' => 'gram18',
        'price_toman' => (int) round($demoRate / 10),
        'price_irr' => $demoRate,
        'updated_at' => $updatedAt,
        'market_open' => null,
        'source_name' => 'نرخ آزمایشی روژین',
        'source_url' => null,
        'source_label' => $demoSettings['gold_rate_source_label'] ?? 'نرخ آزمایشی پروژه دانشگاهی',
        'change_pct' => null,
        'demo' => true,
    ]]);
}
$key=trim(setting('TALASANJ_API_KEY'));
$cacheTtl = $key !== '' ? 300 : 3600;
$maxAgeSeconds = $key !== '' ? 1800 : 3600;
$cacheFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'rozhin-gold-price-' . substr(hash('sha256', setting('ROZHIN_DB_NAME') . '|' . setting('ROZHIN_PUBLIC_URL')), 0, 20) . '.json';
if (is_file($cacheFile) && (time() - (int)filemtime($cacheFile)) < $cacheTtl) {
    $cached = json_decode((string)@file_get_contents($cacheFile), true);
    $cachedUpdatedAt = is_array($cached) ? strtotime((string)($cached['data']['updated_at'] ?? '')) : false;
    $cachedAge = $cachedUpdatedAt === false ? null : time() - $cachedUpdatedAt;
    if (is_array($cached) &&
        isset($cached['data']['price_irr']) &&
        is_numeric($cached['data']['price_irr']) &&
        (int)$cached['data']['price_irr'] > 0 &&
        $cachedAge !== null &&
        $cachedAge <= $maxAgeSeconds &&
        $cachedAge >= -300) {
        respond($cached);
    }
}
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
if($age>$maxAgeSeconds||$age< -300)respond(['error'=>'زمان آخرین نرخ دریافتی معتبر نیست؛ قیمت برای فروش استفاده نمی‌شود.'],503);
$response = ['data'=>['symbol'=>'gram18','price_toman'=>(int)$price,'price_irr'=>(int)$price*10,'updated_at'=>$updated,'market_open'=>$data['market_open']??null,'source_name'=>'طلاسنج','source_url'=>'https://talasanj.info','source_label'=>'قیمت‌ها از طلاسنج','change_pct'=>$data['prices']['gram18']['change_pct']??null]];
$encoded = json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
if ($encoded !== false) {
    $temporaryFile = $cacheFile . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($temporaryFile, $encoded, LOCK_EX) !== false) {
        @rename($temporaryFile, $cacheFile);
        if (is_file($temporaryFile)) @unlink($temporaryFile);
    }
}
respond($response);
