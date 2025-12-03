const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission, requireAnyPermission } = require('../middleware/permissions');

const router = express.Router();

// Helper function to generate reference
const generateReference = async (warehouseCode, operationType) => {
    try {
        // Call stored procedure
        await db.query('CALL sp_generate_reference(?, ?, @ref)', [warehouseCode, operationType]);
        // Get the output parameter
        const [refs] = await db.query('SELECT @ref as reference');
        if (refs && refs.length > 0 && refs[0].reference) {
            return refs[0].reference;
        }
        // Fallback if stored procedure fails
        const timestamp = Date.now().toString().slice(-6);
        const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : operationType === 'transfer' ? 'TRF' : 'ADJ';
        return `${warehouseCode}/${prefix}/${timestamp}`;
    } catch (error) {
        console.error('Error generating reference:', error);
        // Fallback reference generation
        const timestamp = Date.now().toString().slice(-6);
        const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : operationType === 'transfer' ? 'TRF' : 'ADJ';
        return `${warehouseCode}/${prefix}/${timestamp}`;
    }
};

// Get all operations with filters
router.get('/', authenticate, async (req, res) => {
    try {
        const { operation_type, status, warehouse_id, location_id, contact_id, search } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (operation_type) {
            whereClause += ' AND o.operation_type = ?';
            params.push(operation_type);
        }

        if (status) {
            whereClause += ' AND o.status = ?';
            params.push(status);
        }

        if (warehouse_id) {
            whereClause += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            params.push(warehouse_id, warehouse_id);
        }

        if (location_id) {
            whereClause += ' AND (o.from_location_id = ? OR o.to_location_id = ?)';
            params.push(location_id, location_id);
        }

        if (contact_id) {
            whereClause += ' AND o.contact_id = ?';
            params.push(contact_id);
        }

        if (search) {
            whereClause += ' AND (o.reference LIKE ? OR c.name LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm);
        }

        const [operations] = await db.query(
            `SELECT o.*,
              u.full_name as responsible_name,
              l_from.name as from_location_name,
              l_to.name as to_location_name,
              l_from.warehouse_id as from_warehouse_id,
              l_to.warehouse_id as to_warehouse_id,
              c.name as contact_name,
              COUNT(oi.id) as item_count
       FROM operations o
       LEFT JOIN users u ON o.responsible_user_id = u.id
       LEFT JOIN locations l_from ON o.from_location_id = l_from.id
       LEFT JOIN locations l_to ON o.to_location_id = l_to.id
       LEFT JOIN contacts c ON o.contact_id = c.id
       LEFT JOIN operation_items oi ON o.id = oi.operation_id
       ${whereClause}
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
            params
        );

        res.json({ success: true, data: operations });
    } catch (error) {
        console.error('Get operations error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch operations' });
    }
});

// Get single operation with items
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [operations] = await db.query(
            `SELECT o.*,
              u.full_name as responsible_name,
              l_from.name as from_location_name,
              l_to.name as to_location_name,
              c.name as contact_name
       FROM operations o
       LEFT JOIN users u ON o.responsible_user_id = u.id
       LEFT JOIN locations l_from ON o.from_location_id = l_from.id
       LEFT JOIN locations l_to ON o.to_location_id = l_to.id
       LEFT JOIN contacts c ON o.contact_id = c.id
       WHERE o.id = ?`,
            [id]
        );

        if (operations.length === 0) {
            return res.status(404).json({ success: false, message: 'Operation not found' });
        }

        const [items] = await db.query(
            `SELECT oi.*, p.name as product_name, p.sku, p.unit_of_measure,
              si.quantity_available as available_stock
       FROM operation_items oi
       JOIN products p ON oi.product_id = p.id
       LEFT JOIN stock_inventory si ON p.id = si.product_id 
         AND si.location_id = (SELECT from_location_id FROM operations WHERE id = ?)
       WHERE oi.operation_id = ?`,
            [id, id]
        );

        res.json({
            success: true,
            data: {
                ...operations[0],
                items
            }
        });
    } catch (error) {
        console.error('Get operation error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch operation' });
    }
});

// Create operation (Admin and Manager only, Staff cannot create)
router.post('/', authenticate, requireAnyPermission('operations.create'), [
    body('operation_type').isIn(['receipt', 'delivery', 'transfer', 'adjustment']).withMessage('Valid operation type required'),
    body('to_location_id').custom((value, { req }) => {
        if (req.body.operation_type === 'receipt' && !value) {
            throw new Error('To location required for receipts');
        }
        return true;
    }),
    body('from_location_id').custom((value, { req }) => {
        if ((req.body.operation_type === 'delivery' || req.body.operation_type === 'transfer') && !value) {
            throw new Error('From location required for deliveries and transfers');
        }
        return true;
    })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const {
            operation_type,
            from_location_id,
            to_location_id,
            contact_id,
            scheduled_date,
            notes,
            items
        } = req.body;

        // Validate items
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: 'At least one item is required' });
        }

        // Validate each item
        for (const item of items) {
            if (!item.product_id || !item.quantity || item.quantity <= 0) {
                return res.status(400).json({ success: false, message: 'Each item must have a valid product and quantity > 0' });
            }
        }

        // Get warehouse code from location (handle null/empty values)
        let warehouseCode = 'WH';
        const locationId = to_location_id || from_location_id;
        
        if (locationId) {
            try {
                const [locations] = await db.query(
                    'SELECT w.short_code FROM locations l JOIN warehouses w ON l.warehouse_id = w.id WHERE l.id = ?',
                    [locationId]
                );
                if (locations.length > 0 && locations[0].short_code) {
                    warehouseCode = locations[0].short_code;
                }
            } catch (err) {
                console.error('Error fetching warehouse code:', err);
                // Continue with default 'WH' code
            }
        }

        // Generate reference
        const reference = await generateReference(warehouseCode, operation_type);

        // Create operation
        const [result] = await db.query(
            `INSERT INTO operations 
       (reference, operation_type, from_location_id, to_location_id, contact_id,
        responsible_user_id, scheduled_date, notes, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
            [
                reference, 
                operation_type, 
                from_location_id || null, 
                to_location_id || null,
                contact_id || null, 
                req.user.id, 
                scheduled_date || null, 
                notes || null, 
                req.user.id
            ]
        );

        const operationId = result.insertId;

        // Add items
        for (const item of items) {
            await db.query(
                'INSERT INTO operation_items (operation_id, product_id, quantity, unit_cost, notes) VALUES (?, ?, ?, ?, ?)',
                [
                    operationId, 
                    parseInt(item.product_id), 
                    parseFloat(item.quantity), 
                    item.unit_cost ? parseFloat(item.unit_cost) : null, 
                    item.notes || null
                ]
            );
        }

        res.status(201).json({
            success: true,
            message: 'Operation created successfully',
            data: { id: operationId, reference }
        });
    } catch (error) {
        console.error('Create operation error:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            sqlState: error.sqlState,
            sqlMessage: error.sqlMessage,
            stack: error.stack
        });
        res.status(500).json({ 
            success: false, 
            message: 'Failed to create operation',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Update operation (Admin and Manager can update, Staff can only update quantities)
router.put('/:id', authenticate, requireAnyPermission('operations.update'), async (req, res) => {
    try {
        const { id } = req.params;
        const { scheduled_date, notes, status, items } = req.body;

        // Get current operation
        const [operations] = await db.query('SELECT status FROM operations WHERE id = ?', [id]);
        if (operations.length === 0) {
            return res.status(404).json({ success: false, message: 'Operation not found' });
        }

        const currentStatus = operations[0].status;

        // Only allow updates if not done
        if (currentStatus === 'done') {
            return res.status(400).json({ success: false, message: 'Cannot update completed operation' });
        }

        // Update operation
        await db.query(
            `UPDATE operations SET
       scheduled_date = COALESCE(?, scheduled_date),
       notes = COALESCE(?, notes),
       status = COALESCE(?, status)
       WHERE id = ?`,
            [scheduled_date, notes, status, id]
        );

        // Update items if provided
        if (items && currentStatus === 'draft') {
            // Delete existing items
            await db.query('DELETE FROM operation_items WHERE operation_id = ?', [id]);

            // Insert new items
            for (const item of items) {
                await db.query(
                    'INSERT INTO operation_items (operation_id, product_id, quantity, unit_cost, notes) VALUES (?, ?, ?, ?, ?)',
                    [id, item.product_id, item.quantity, item.unit_cost || null, item.notes || null]
                );
            }
        }

        res.json({ success: true, message: 'Operation updated successfully' });
    } catch (error) {
        console.error('Update operation error:', error);
        res.status(500).json({ success: false, message: 'Failed to update operation' });
    }
});

// Validate operation (move to ready status) - Admin and Manager only
router.post('/:id/validate', authenticate, requirePermission('operations.validate'), async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query('CALL sp_validate_operation(?, @success, @message)', [id]);
        const [output] = await db.query('SELECT @success as success, @message as message');

        if (output[0].success) {
            res.json({ success: true, message: output[0].message });
        } else {
            res.status(400).json({ success: false, message: output[0].message });
        }
    } catch (error) {
        console.error('Validate operation error:', error);
        res.status(500).json({ success: false, message: 'Failed to validate operation' });
    }
});

// Complete operation (move to done status and update stock) - Admin and Manager only
router.post('/:id/complete', authenticate, requirePermission('operations.complete'), async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query('CALL sp_complete_operation(?, ?, @success, @message)', [id, req.user.id]);
        const [output] = await db.query('SELECT @success as success, @message as message');

        if (output[0].success) {
            res.json({ success: true, message: output[0].message });
        } else {
            res.status(400).json({ success: false, message: output[0].message });
        }
    } catch (error) {
        console.error('Complete operation error:', error);
        res.status(500).json({ success: false, message: 'Failed to complete operation' });
    }
});

// Cancel operation
router.post('/:id/cancel', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [operations] = await db.query('SELECT status FROM operations WHERE id = ?', [id]);
        if (operations.length === 0) {
            return res.status(404).json({ success: false, message: 'Operation not found' });
        }

        if (operations[0].status === 'done') {
            return res.status(400).json({ success: false, message: 'Cannot cancel completed operation' });
        }

        await db.query('UPDATE operations SET status = ? WHERE id = ?', ['cancelled', id]);

        res.json({ success: true, message: 'Operation cancelled successfully' });
    } catch (error) {
        console.error('Cancel operation error:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel operation' });
    }
});

module.exports = router;

