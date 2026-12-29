<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
require_once __DIR__ . '/../src/order_reservations.php';

try {
    $count = expireUnpaidOrders(database());
    fwrite(STDOUT, "Expired and released {$count} unpaid order(s).\n");
} catch (Throwable $error) {
    error_log((string) $error);
    fwrite(STDERR, "Unable to expire unpaid orders. Check the database connection and migration.\n");
    exit(1);
}
