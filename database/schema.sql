-- =====================================================
-- StockMaster Database Schema
-- Highly Scalable, Flexible, Industry-Ready Design
-- =====================================================

-- Drop existing tables if they exist (for clean setup)
SET FOREIGN_KEY_CHECKS = 0;

-- =====================================================
-- 1. USER MANAGEMENT & AUTHENTICATION
-- =====================================================

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `login_id` VARCHAR(100) NOT NULL UNIQUE,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(255) DEFAULT NULL,
  `role` ENUM('admin', 'manager', 'staff') DEFAULT 'staff',
  `is_active` BOOLEAN DEFAULT TRUE,
  `last_login` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_login_id` (`login_id`),
  INDEX `idx_email` (`email`),
  INDEX `idx_role` (`role`),
  INDEX `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `otp_verifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `otp_code` VARCHAR(10) NOT NULL,
  `otp_type` ENUM('password_reset', 'email_verification') NOT NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `is_used` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_user_otp` (`user_id`, `otp_code`, `is_used`),
  INDEX `idx_expires_at` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 2. WAREHOUSE & LOCATION MANAGEMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS `warehouses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `short_code` VARCHAR(50) NOT NULL UNIQUE,
  `address` TEXT DEFAULT NULL,
  `contact_person` VARCHAR(255) DEFAULT NULL,
  `contact_phone` VARCHAR(50) DEFAULT NULL,
  `contact_email` VARCHAR(255) DEFAULT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_short_code` (`short_code`),
  INDEX `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `locations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `warehouse_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `short_code` VARCHAR(50) NOT NULL,
  `location_type` ENUM('rack', 'shelf', 'room', 'zone', 'other') DEFAULT 'other',
  `parent_location_id` INT UNSIGNED DEFAULT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`parent_location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  UNIQUE KEY `unique_warehouse_location_code` (`warehouse_id`, `short_code`),
  INDEX `idx_warehouse_id` (`warehouse_id`),
  INDEX `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 3. PRODUCT MANAGEMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS `product_categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `description` TEXT DEFAULT NULL,
  `parent_category_id` INT UNSIGNED DEFAULT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`parent_category_id`) REFERENCES `product_categories`(`id`) ON DELETE SET NULL,
  INDEX `idx_code` (`code`),
  INDEX `idx_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `sku` VARCHAR(100) NOT NULL UNIQUE,
  `barcode` VARCHAR(100) DEFAULT NULL,
  `category_id` INT UNSIGNED DEFAULT NULL,
  `unit_of_measure` VARCHAR(50) NOT NULL DEFAULT 'pcs',
  `description` TEXT DEFAULT NULL,
  `per_unit_cost` DECIMAL(15, 2) DEFAULT 0.00,
  `selling_price` DECIMAL(15, 2) DEFAULT NULL,
  `reorder_level` DECIMAL(15, 3) DEFAULT 0.000,
  `reorder_quantity` DECIMAL(15, 3) DEFAULT 0.000,
  `min_stock_level` DECIMAL(15, 3) DEFAULT 0.000,
  `max_stock_level` DECIMAL(15, 3) DEFAULT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`category_id`) REFERENCES `product_categories`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_sku` (`sku`),
  INDEX `idx_barcode` (`barcode`),
  INDEX `idx_category` (`category_id`),
  INDEX `idx_is_active` (`is_active`),
  FULLTEXT INDEX `idx_search` (`name`, `sku`, `description`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 4. STOCK INVENTORY (Location-based Stock)
-- =====================================================

CREATE TABLE IF NOT EXISTS `stock_inventory` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `location_id` INT UNSIGNED NOT NULL,
  `quantity_on_hand` DECIMAL(15, 3) NOT NULL DEFAULT 0.000,
  `quantity_reserved` DECIMAL(15, 3) NOT NULL DEFAULT 0.000,
  `quantity_available` DECIMAL(15, 3) GENERATED ALWAYS AS (`quantity_on_hand` - `quantity_reserved`) STORED,
  `last_counted_at` DATETIME DEFAULT NULL,
  `last_movement_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_product_location` (`product_id`, `location_id`),
  INDEX `idx_product_id` (`product_id`),
  INDEX `idx_location_id` (`location_id`),
  INDEX `idx_quantity_available` (`quantity_available`),
  INDEX `idx_last_movement` (`last_movement_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 5. CONTACTS (Suppliers, Customers, Vendors)
-- =====================================================

CREATE TABLE IF NOT EXISTS `contacts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `contact_type` ENUM('supplier', 'customer', 'vendor', 'internal') NOT NULL,
  `email` VARCHAR(255) DEFAULT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `tax_id` VARCHAR(100) DEFAULT NULL,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_contact_type` (`contact_type`),
  INDEX `idx_is_active` (`is_active`),
  FULLTEXT INDEX `idx_search` (`name`, `email`, `phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 6. OPERATIONS (Receipts, Deliveries, Transfers, Adjustments)
-- =====================================================

CREATE TABLE IF NOT EXISTS `operations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(100) NOT NULL UNIQUE,
  `operation_type` ENUM('receipt', 'delivery', 'transfer', 'adjustment') NOT NULL,
  `status` ENUM('draft', 'waiting', 'ready', 'done', 'cancelled') DEFAULT 'draft',
  `from_location_id` INT UNSIGNED DEFAULT NULL,
  `to_location_id` INT UNSIGNED DEFAULT NULL,
  `contact_id` INT UNSIGNED DEFAULT NULL,
  `responsible_user_id` INT UNSIGNED NOT NULL,
  `scheduled_date` DATE DEFAULT NULL,
  `completed_date` DATETIME DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`from_location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`to_location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`responsible_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  INDEX `idx_reference` (`reference`),
  INDEX `idx_operation_type` (`operation_type`),
  INDEX `idx_status` (`status`),
  INDEX `idx_scheduled_date` (`scheduled_date`),
  INDEX `idx_from_location` (`from_location_id`),
  INDEX `idx_to_location` (`to_location_id`),
  INDEX `idx_contact` (`contact_id`),
  INDEX `idx_responsible` (`responsible_user_id`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `operation_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `operation_id` BIGINT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `quantity` DECIMAL(15, 3) NOT NULL,
  `unit_cost` DECIMAL(15, 2) DEFAULT NULL,
  `total_cost` DECIMAL(15, 2) GENERATED ALWAYS AS (`quantity` * COALESCE(`unit_cost`, 0)) STORED,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT,
  INDEX `idx_operation_id` (`operation_id`),
  INDEX `idx_product_id` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 7. STOCK MOVEMENT HISTORY (Audit Trail)
-- =====================================================

CREATE TABLE IF NOT EXISTS `stock_movements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `operation_id` BIGINT UNSIGNED DEFAULT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `from_location_id` INT UNSIGNED DEFAULT NULL,
  `to_location_id` INT UNSIGNED DEFAULT NULL,
  `movement_type` ENUM('in', 'out', 'transfer', 'adjustment') NOT NULL,
  `quantity` DECIMAL(15, 3) NOT NULL,
  `unit_cost` DECIMAL(15, 2) DEFAULT NULL,
  `reference` VARCHAR(100) DEFAULT NULL,
  `movement_date` DATETIME NOT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`operation_id`) REFERENCES `operations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`from_location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`to_location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  INDEX `idx_operation_id` (`operation_id`),
  INDEX `idx_product_id` (`product_id`),
  INDEX `idx_movement_type` (`movement_type`),
  INDEX `idx_movement_date` (`movement_date`),
  INDEX `idx_reference` (`reference`),
  INDEX `idx_from_location` (`from_location_id`),
  INDEX `idx_to_location` (`to_location_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 8. REFERENCE SEQUENCES (Auto-increment references)
-- =====================================================

CREATE TABLE IF NOT EXISTS `reference_sequences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `warehouse_code` VARCHAR(10) NOT NULL,
  `operation_type` ENUM('receipt', 'delivery', 'transfer', 'adjustment') NOT NULL,
  `sequence_number` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_reset_date` DATE DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_warehouse_operation` (`warehouse_code`, `operation_type`),
  INDEX `idx_warehouse_code` (`warehouse_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 9. SYSTEM SETTINGS & CONFIGURATION
-- =====================================================

CREATE TABLE IF NOT EXISTS `system_settings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(100) NOT NULL UNIQUE,
  `setting_value` TEXT DEFAULT NULL,
  `setting_type` ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
  `description` TEXT DEFAULT NULL,
  `updated_by` INT UNSIGNED DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON SET NULL,
  INDEX `idx_setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 10. AUDIT LOG (Optional but recommended)
-- =====================================================

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` BIGINT UNSIGNED DEFAULT NULL,
  `old_values` JSON DEFAULT NULL,
  `new_values` JSON DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `user_agent` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON SET NULL,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_action_type` (`action_type`),
  INDEX `idx_entity` (`entity_type`, `entity_id`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- INITIAL DATA & INDEXES
-- =====================================================

-- Insert default system settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `setting_type`, `description`) VALUES
('low_stock_threshold_percentage', '10', 'number', 'Percentage threshold for low stock alerts'),
('enable_stock_reservation', 'true', 'boolean', 'Enable stock reservation for pending operations'),
('default_warehouse', NULL, 'string', 'Default warehouse ID'),
('reference_format', 'WH/{TYPE}/{SEQ}', 'string', 'Reference number format pattern')
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);

