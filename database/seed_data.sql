-- =====================================================
-- StockMaster Seed Data
-- Sample data for testing and development
-- =====================================================

-- Note: Password hashes are for 'admin123', 'manager123', 'staff123'
-- These should be regenerated in production using bcrypt

-- Insert default admin user
-- Passwords: admin123, manager123, staff123
INSERT IGNORE INTO `users` (`id`, `login_id`, `email`, `password_hash`, `full_name`, `role`, `is_active`) VALUES
(1, 'admin', 'admin@stockmaster.com', '$2a$10$YKgmJlPuo2aNC2pRuixEKeY8Ie59MenZTao1X9L0cAkaZ8204tOfW', 'System Administrator', 'admin', TRUE),
(2, 'manager1', 'manager@stockmaster.com', '$2a$10$eo1cjbq3eVR7RLD.cgkvwerAR2jQQdYccOZXzlolS3Hje8gk8GKva', 'Inventory Manager', 'manager', TRUE),
(3, 'staff1', 'staff@stockmaster.com', '$2a$10$gfZN27mZ6bsbyjtrLiMZSOPsgHFO6aZzn6UVROmd7Eu6.LF6jYlrm', 'Warehouse Staff', 'staff', TRUE);

-- Insert sample warehouses
INSERT IGNORE INTO `warehouses` (`id`, `name`, `short_code`, `address`, `contact_person`, `contact_phone`, `contact_email`, `is_active`, `created_by`) VALUES
(1, 'Main Warehouse', 'WH', '123 Industrial Street, City, State 12345', 'John Doe', '+1-555-0100', 'john@warehouse.com', TRUE, 1),
(2, 'Production Floor', 'PF', '456 Manufacturing Ave, City, State 12345', 'Jane Smith', '+1-555-0101', 'jane@production.com', TRUE, 1),
(3, 'Distribution Center', 'DC', '789 Logistics Blvd, City, State 12345', 'Bob Johnson', '+1-555-0102', 'bob@distribution.com', TRUE, 1);

-- Insert sample locations
INSERT IGNORE INTO `locations` (`id`, `warehouse_id`, `name`, `short_code`, `location_type`, `is_active`, `created_by`) VALUES
(1, 1, 'Stock Area 1', 'STOCK1', 'zone', TRUE, 1),
(2, 1, 'Stock Area 2', 'STOCK2', 'zone', TRUE, 1),
(3, 1, 'Rack A', 'RACK-A', 'rack', TRUE, 1),
(4, 1, 'Rack B', 'RACK-B', 'rack', TRUE, 1),
(5, 2, 'Production Rack', 'PROD-RACK', 'rack', TRUE, 1),
(6, 2, 'Assembly Area', 'ASSEMBLY', 'zone', TRUE, 1),
(7, 3, 'Shipping Area', 'SHIP-AREA', 'zone', TRUE, 1),
(8, 3, 'Receiving Dock', 'RECEIVE', 'zone', TRUE, 1);

-- Insert sample product categories
INSERT IGNORE INTO `product_categories` (`id`, `name`, `code`, `description`, `is_active`) VALUES
(1, 'Furniture', 'FURN', 'Office and home furniture', TRUE),
(2, 'Electronics', 'ELEC', 'Electronic devices and components', TRUE),
(3, 'Raw Materials', 'RAW', 'Raw materials for production', TRUE),
(4, 'Finished Goods', 'FG', 'Completed products ready for sale', TRUE);

-- Insert sample products
INSERT IGNORE INTO `products` (`id`, `name`, `sku`, `category_id`, `unit_of_measure`, `per_unit_cost`, `selling_price`, `reorder_level`, `reorder_quantity`, `min_stock_level`, `max_stock_level`, `is_active`, `created_by`) VALUES
(1, 'Desk', 'DESK001', 1, 'pcs', 3000.00, 4500.00, 10, 20, 5, 100, TRUE, 1),
(2, 'Table', 'TABLE001', 1, 'pcs', 3000.00, 4500.00, 10, 20, 5, 100, TRUE, 1),
(3, 'Steel Rods', 'STEEL001', 3, 'kg', 50.00, 75.00, 100, 200, 50, 1000, TRUE, 1),
(4, 'Office Chair', 'CHAIR001', 1, 'pcs', 2500.00, 3750.00, 15, 30, 8, 150, TRUE, 1),
(5, 'Computer Monitor', 'MON001', 2, 'pcs', 8000.00, 12000.00, 5, 10, 3, 50, TRUE, 1);

-- Insert sample contacts
INSERT IGNORE INTO `contacts` (`id`, `name`, `contact_type`, `email`, `phone`, `address`, `tax_id`, `is_active`, `created_by`) VALUES
(1, 'Anno Interior', 'supplier', 'contact@annointerior.com', '+1-555-0200', '123 Supplier Street, City, State', 'TAX-SUP-001', TRUE, 1),
(2, 'ABC Manufacturing', 'supplier', 'sales@abc.com', '+1-555-0201', '456 Manufacturing Ave, City, State', 'TAX-SUP-002', TRUE, 1),
(3, 'XYZ Distributors', 'customer', 'orders@xyz.com', '+1-555-0202', '789 Customer Blvd, City, State', 'TAX-CUST-001', TRUE, 1),
(4, 'Global Supplies Inc', 'vendor', 'info@globalsupplies.com', '+1-555-0203', '321 Vendor Road, City, State', 'TAX-VEN-001', TRUE, 1);

-- Insert initial stock inventory
INSERT IGNORE INTO `stock_inventory` (`product_id`, `location_id`, `quantity_on_hand`, `quantity_reserved`, `last_movement_at`) VALUES
(1, 1, 50.000, 0.000, NOW()),
(1, 2, 30.000, 0.000, NOW()),
(2, 1, 50.000, 0.000, NOW()),
(3, 1, 200.000, 0.000, NOW()),
(4, 1, 25.000, 0.000, NOW()),
(5, 1, 10.000, 0.000, NOW()),
(3, 5, 150.000, 0.000, NOW()),
(4, 3, 20.000, 0.000, NOW());

-- Initialize reference sequences
INSERT IGNORE INTO `reference_sequences` (`warehouse_code`, `operation_type`, `sequence_number`) VALUES
('WH', 'receipt', 0),
('WH', 'delivery', 0),
('WH', 'transfer', 0),
('WH', 'adjustment', 0),
('PF', 'receipt', 0),
('PF', 'delivery', 0),
('PF', 'transfer', 0),
('PF', 'adjustment', 0),
('DC', 'receipt', 0),
('DC', 'delivery', 0),
('DC', 'transfer', 0),
('DC', 'adjustment', 0);
