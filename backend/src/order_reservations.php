<?php
declare(strict_types=1);

/**
 * Release stock reserved by unpaid orders after the payment window expires.
 * The order row is locked so concurrent API requests cannot release it twice.
 */
function expireUnpaidOrders(PDO $db, int $limit = 100): int
{
    $limit = max(1, min(500, $limit));
    $db->beginTransaction();

    try {
        $orders = $db->query(
            "SELECT id, order_number
             FROM orders
             WHERE status = 'awaiting_payment'
               AND reservation_expires_at IS NOT NULL
               AND reservation_expires_at <= NOW()
               AND NOT EXISTS (
                   SELECT 1 FROM payments
                   WHERE payments.order_id = orders.id AND payments.status = 'successful'
               )
             ORDER BY id ASC
             LIMIT {$limit}
             FOR UPDATE"
        )->fetchAll();

        if (!$orders) {
            $db->commit();
            return 0;
        }

        $itemsQuery = $db->prepare(
            'SELECT product_id, SUM(quantity) AS quantity
             FROM order_items
             WHERE order_id = :order_id AND product_id IS NOT NULL
             GROUP BY product_id'
        );
        $restoreStock = $db->prepare(
            'UPDATE products SET stock_quantity = stock_quantity + :quantity WHERE id = :id'
        );
        $movement = $db->prepare(
            "INSERT INTO inventory_movements
             (product_id, movement_type, quantity_change, description, reference_type, reference_id)
             VALUES (:product_id, 'release', :quantity_change, :description, 'order', :reference_id)"
        );
        $cancel = $db->prepare(
            "UPDATE orders
             SET status = 'cancelled',
                 notes = CONCAT(COALESCE(notes, ''), CASE WHEN COALESCE(notes, '') = '' THEN '' ELSE CHAR(10) END,
                                'لغو خودکار پس از پایان مهلت پرداخت')
             WHERE id = :id AND status = 'awaiting_payment'"
        );

        foreach ($orders as $order) {
            $itemsQuery->execute(['order_id' => $order['id']]);
            foreach ($itemsQuery->fetchAll() as $item) {
                $productId = (int) $item['product_id'];
                $quantity = (int) $item['quantity'];
                if ($productId < 1 || $quantity < 1) {
                    continue;
                }

                $restoreStock->execute(['quantity' => $quantity, 'id' => $productId]);
                if ($restoreStock->rowCount() !== 1) {
                    throw new RuntimeException('Unable to restore reserved product stock.');
                }
                $movement->execute([
                    'product_id' => $productId,
                    'quantity_change' => $quantity,
                    'description' => 'آزادسازی خودکار رزرو سفارش ' . $order['order_number'],
                    'reference_id' => $order['id'],
                ]);
            }
            $cancel->execute(['id' => $order['id']]);
        }

        $db->commit();
        return count($orders);
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}
