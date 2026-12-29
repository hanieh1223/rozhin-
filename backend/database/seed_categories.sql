INSERT INTO categories (slug, name, is_active) VALUES
('service', 'سرویس', 1),
('half-set', 'نیم ست', 1),
('bracelet', 'دستبند', 1),
('ring-band', 'حلقه', 1),
('ring', 'انگشتر', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), is_active = VALUES(is_active);
