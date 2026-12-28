<?php
declare(strict_types=1);require_once __DIR__.'/../../../src/customer_auth.php';if(($_SERVER['REQUEST_METHOD']??'GET')!=='GET'){header('Allow: GET, OPTIONS');respond(['error'=>'Method not allowed.'],405);}$customer=currentCustomer();respond(['authenticated'=>$customer!==null,'customer'=>$customer,'csrf_token'=>customerCsrfToken()]);
