<?php
declare(strict_types=1);require_once __DIR__.'/../../../src/customer_auth.php';if(($_SERVER['REQUEST_METHOD']??'GET')!=='GET'){header('Allow: GET, OPTIONS');respond(['error'=>'Method not allowed.'],405);}respond(['authenticated'=>currentCustomer()!==null,'customer'=>currentCustomer(),'csrf_token'=>customerCsrfToken()]);
