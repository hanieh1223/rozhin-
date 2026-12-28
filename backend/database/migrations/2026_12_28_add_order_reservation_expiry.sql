-- Run once after backing up the existing database.
-- Unpaid reservations expire after 30 minutes; API requests and the CLI task process expirations.
ALTER TABLE orders
    ADD COLUMN reservation_expires_at DATETIME NULL AFTER status,
    ADD KEY idx_orders_expiry_status (status, reservation_expires_at);
