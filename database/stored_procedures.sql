-- =====================================================
-- StockMaster Stored Procedures
-- Business logic for critical operations
-- =====================================================

DELIMITER //

-- =====================================================
-- Generate Next Reference Number
-- =====================================================
CREATE PROCEDURE IF NOT EXISTS `sp_generate_reference`(
    IN p_warehouse_code VARCHAR(10),
    IN p_operation_type ENUM('receipt', 'delivery', 'transfer', 'adjustment'),
    OUT p_reference VARCHAR(100)
)
BEGIN
    DECLARE v_sequence INT UNSIGNED DEFAULT 0;
    DECLARE v_operation_prefix VARCHAR(10);
    
    -- Set operation prefix
    CASE p_operation_type
        WHEN 'receipt' THEN SET v_operation_prefix = 'IN';
        WHEN 'delivery' THEN SET v_operation_prefix = 'OUT';
        WHEN 'transfer' THEN SET v_operation_prefix = 'TRF';
        WHEN 'adjustment' THEN SET v_operation_prefix = 'ADJ';
    END CASE;
    
    -- Get and increment sequence
    INSERT INTO `reference_sequences` (`warehouse_code`, `operation_type`, `sequence_number`)
    VALUES (p_warehouse_code, p_operation_type, 1)
    ON DUPLICATE KEY UPDATE 
        `sequence_number` = `sequence_number` + 1;
    
    -- Get the updated sequence
    SELECT `sequence_number` INTO v_sequence
    FROM `reference_sequences`
    WHERE `warehouse_code` = p_warehouse_code 
      AND `operation_type` = p_operation_type;
    
    -- Generate reference
    SET p_reference = CONCAT(p_warehouse_code, '/', v_operation_prefix, '/', LPAD(v_sequence, 4, '0'));
END //

-- =====================================================
-- Update Stock Inventory (Atomic Operation)
-- =====================================================
CREATE PROCEDURE IF NOT EXISTS `sp_update_stock`(
    IN p_product_id INT UNSIGNED,
    IN p_location_id INT UNSIGNED,
    IN p_quantity_change DECIMAL(15, 3),
    IN p_movement_type ENUM('in', 'out', 'transfer', 'adjustment'),
    OUT p_success BOOLEAN
)
BEGIN
    DECLARE v_current_qty DECIMAL(15, 3) DEFAULT 0;
    DECLARE v_new_qty DECIMAL(15, 3) DEFAULT 0;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_success = FALSE;
    END;
    
    START TRANSACTION;
    
    -- Get current quantity
    SELECT COALESCE(`quantity_on_hand`, 0) INTO v_current_qty
    FROM `stock_inventory`
    WHERE `product_id` = p_product_id 
      AND `location_id` = p_location_id
    FOR UPDATE;
    
    -- Calculate new quantity
    IF p_movement_type = 'out' OR p_movement_type = 'adjustment' THEN
        SET v_new_qty = v_current_qty - ABS(p_quantity_change);
    ELSE
        SET v_new_qty = v_current_qty + ABS(p_quantity_change);
    END IF;
    
    -- Prevent negative stock (except for adjustments which can be negative)
    IF v_new_qty < 0 AND p_movement_type != 'adjustment' THEN
        SET p_success = FALSE;
        ROLLBACK;
    ELSE
        -- Insert or update stock
        INSERT INTO `stock_inventory` (`product_id`, `location_id`, `quantity_on_hand`, `last_movement_at`)
        VALUES (p_product_id, p_location_id, v_new_qty, NOW())
        ON DUPLICATE KEY UPDATE
            `quantity_on_hand` = v_new_qty,
            `last_movement_at` = NOW();
        
        SET p_success = TRUE;
        COMMIT;
    END IF;
END //

-- =====================================================
-- Validate Operation and Update Stock
-- =====================================================
CREATE PROCEDURE IF NOT EXISTS `sp_validate_operation`(
    IN p_operation_id BIGINT UNSIGNED,
    OUT p_success BOOLEAN,
    OUT p_message VARCHAR(255)
)
sp: BEGIN
    DECLARE v_operation_type VARCHAR(20);
    DECLARE v_status VARCHAR(20);
    DECLARE v_from_location_id INT UNSIGNED;
    DECLARE v_to_location_id INT UNSIGNED;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_product_id INT UNSIGNED;
    DECLARE v_quantity DECIMAL(15, 3);
    DECLARE v_stock_qty DECIMAL(15, 3);
    DECLARE v_warehouse_code VARCHAR(10);
    DECLARE v_movement_type VARCHAR(20);
    
    DECLARE cur_items CURSOR FOR
        SELECT `product_id`, `quantity`
        FROM `operation_items`
        WHERE `operation_id` = p_operation_id;
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;
    
    -- Get operation details
    SELECT `operation_type`, `status`, `from_location_id`, `to_location_id`
    INTO v_operation_type, v_status, v_from_location_id, v_to_location_id
    FROM `operations`
    WHERE `id` = p_operation_id;
    
    -- Check if operation exists
    IF v_operation_type IS NULL THEN
        SET p_success = FALSE;
        SET p_message = 'Operation not found';
        LEAVE sp;
    END IF;
    
    -- Check if already done
    IF v_status = 'done' THEN
        SET p_success = FALSE;
        SET p_message = 'Operation already completed';
        LEAVE sp;
    END IF;
    
    -- Determine movement type
    CASE v_operation_type
        WHEN 'receipt' THEN SET v_movement_type = 'in';
        WHEN 'delivery' THEN SET v_movement_type = 'out';
        WHEN 'transfer' THEN SET v_movement_type = 'transfer';
        WHEN 'adjustment' THEN SET v_movement_type = 'adjustment';
    END CASE;
    
    -- Validate stock availability for outbound operations
    IF v_movement_type = 'out' OR v_movement_type = 'transfer' THEN
        OPEN cur_items;
        
        read_loop: LOOP
            FETCH cur_items INTO v_product_id, v_quantity;
            IF v_done THEN
                LEAVE read_loop;
            END IF;
            
            -- Check stock availability
            SELECT COALESCE(`quantity_available`, 0) INTO v_stock_qty
            FROM `stock_inventory`
            WHERE `product_id` = v_product_id 
              AND `location_id` = v_from_location_id;
            
            IF v_stock_qty < v_quantity THEN
                SET p_success = FALSE;
                SET p_message = CONCAT('Insufficient stock for product ID: ', v_product_id);
                CLOSE cur_items;
                LEAVE sp;
            END IF;
        END LOOP;
        
        CLOSE cur_items;
    END IF;
    
    -- Update operation status
    UPDATE `operations`
    SET `status` = 'ready',
        `updated_at` = NOW()
    WHERE `id` = p_operation_id;
    
    SET p_success = TRUE;
    SET p_message = 'Operation validated successfully';
END //

-- =====================================================
-- Complete Operation and Record Movements
-- =====================================================
CREATE PROCEDURE IF NOT EXISTS `sp_complete_operation`(
    IN p_operation_id BIGINT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_success BOOLEAN,
    OUT p_message VARCHAR(255)
)
sp: BEGIN
    DECLARE v_operation_type VARCHAR(20);
    DECLARE v_status VARCHAR(20);
    DECLARE v_from_location_id INT UNSIGNED;
    DECLARE v_to_location_id INT UNSIGNED;
    DECLARE v_reference VARCHAR(100);
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_product_id INT UNSIGNED;
    DECLARE v_quantity DECIMAL(15, 3);
    DECLARE v_unit_cost DECIMAL(15, 2);
    DECLARE v_movement_type VARCHAR(20);
    DECLARE v_stock_success BOOLEAN;
    
    DECLARE cur_items CURSOR FOR
        SELECT `product_id`, `quantity`, `unit_cost`
        FROM `operation_items`
        WHERE `operation_id` = p_operation_id;
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_success = FALSE;
        SET p_message = 'Error completing operation';
    END;
    
    START TRANSACTION;
    
    -- Get operation details
    SELECT `operation_type`, `status`, `from_location_id`, `to_location_id`, `reference`
    INTO v_operation_type, v_status, v_from_location_id, v_to_location_id, v_reference
    FROM `operations`
    WHERE `id` = p_operation_id
    FOR UPDATE;
    
    -- Validate operation
    IF v_operation_type IS NULL THEN
        SET p_success = FALSE;
        SET p_message = 'Operation not found';
        ROLLBACK;
        LEAVE sp;
    END IF;
    
    IF v_status != 'ready' THEN
        SET p_success = FALSE;
        SET p_message = 'Operation must be in ready status';
        ROLLBACK;
        LEAVE sp;
    END IF;
    
    -- Determine movement type
    CASE v_operation_type
        WHEN 'receipt' THEN SET v_movement_type = 'in';
        WHEN 'delivery' THEN SET v_movement_type = 'out';
        WHEN 'transfer' THEN SET v_movement_type = 'transfer';
        WHEN 'adjustment' THEN SET v_movement_type = 'adjustment';
    END CASE;
    
    -- Process each item
    OPEN cur_items;
    
    read_loop: LOOP
        FETCH cur_items INTO v_product_id, v_quantity, v_unit_cost;
        IF v_done THEN
            LEAVE read_loop;
        END IF;
        
        -- Update stock for outbound (from location)
        IF v_from_location_id IS NOT NULL AND (v_movement_type = 'out' OR v_movement_type = 'transfer') THEN
            CALL `sp_update_stock`(v_product_id, v_from_location_id, v_quantity, v_movement_type, v_stock_success);
            IF NOT v_stock_success THEN
                SET p_success = FALSE;
                SET p_message = CONCAT('Failed to update stock for product ID: ', v_product_id);
                CLOSE cur_items;
                ROLLBACK;
                LEAVE sp;
            END IF;
        END IF;
        
        -- Update stock for inbound (to location)
        IF v_to_location_id IS NOT NULL AND (v_movement_type = 'in' OR v_movement_type = 'transfer') THEN
            CALL `sp_update_stock`(v_product_id, v_to_location_id, v_quantity, 'in', v_stock_success);
            IF NOT v_stock_success THEN
                SET p_success = FALSE;
                SET p_message = CONCAT('Failed to update stock for product ID: ', v_product_id);
                CLOSE cur_items;
                ROLLBACK;
                LEAVE sp;
            END IF;
        END IF;
        
        -- Record movement
        INSERT INTO `stock_movements` (
            `operation_id`, `product_id`, `from_location_id`, `to_location_id`,
            `movement_type`, `quantity`, `unit_cost`, `reference`, `movement_date`, `created_by`
        ) VALUES (
            p_operation_id, v_product_id, v_from_location_id, v_to_location_id,
            v_movement_type, v_quantity, v_unit_cost, v_reference, NOW(), p_user_id
        );
    END LOOP;
    
    CLOSE cur_items;
    
    -- Update operation status
    UPDATE `operations`
    SET `status` = 'done',
        `completed_date` = NOW(),
        `updated_at` = NOW()
    WHERE `id` = p_operation_id;
    
    COMMIT;
    SET p_success = TRUE;
    SET p_message = 'Operation completed successfully';
END //

DELIMITER ;

