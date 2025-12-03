const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get move history with filters
router.get('/', authenticate, async (req, res) => {
    try {
        const {
            movement_type,
            product_id,
            from_location_id,
            to_location_id,
            warehouse_id,
            reference,
            start_date,
            end_date,
            search
        } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (movement_type) {
            whereClause += ' AND sm.movement_type = ?';
            params.push(movement_type);
        }

        if (product_id) {
            whereClause += ' AND sm.product_id = ?';
            params.push(product_id);
        }

        if (from_location_id) {
            whereClause += ' AND sm.from_location_id = ?';
            params.push(from_location_id);
        }

        if (to_location_id) {
            whereClause += ' AND sm.to_location_id = ?';
            params.push(to_location_id);
        }

        if (warehouse_id) {
            whereClause += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            params.push(warehouse_id, warehouse_id);
        }

        if (reference) {
            whereClause += ' AND sm.reference LIKE ?';
            params.push(`%${reference}%`);
        }

        if (start_date) {
            whereClause += ' AND DATE(sm.movement_date) >= ?';
            params.push(start_date);
        }

        if (end_date) {
            whereClause += ' AND DATE(sm.movement_date) <= ?';
            params.push(end_date);
        }

        if (search) {
            whereClause += ' AND (sm.reference LIKE ? OR p.name LIKE ? OR p.sku LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        // Build query with LIMIT as number (not parameterized)
        const limitValue = 1000;
        const query = `SELECT sm.*,
              p.name as product_name, p.sku,
              l_from.name as from_location_name,
              l_to.name as to_location_name,
              l_from.warehouse_id as from_warehouse_id,
              l_to.warehouse_id as to_warehouse_id,
              u.full_name as created_by_name,
              o.operation_type
       FROM stock_movements sm
       JOIN products p ON sm.product_id = p.id
       LEFT JOIN locations l_from ON sm.from_location_id = l_from.id
       LEFT JOIN locations l_to ON sm.to_location_id = l_to.id
       LEFT JOIN users u ON sm.created_by = u.id
       LEFT JOIN operations o ON sm.operation_id = o.id
       ${whereClause}
       ORDER BY sm.movement_date DESC, sm.created_at DESC
       LIMIT ${limitValue}`;
       
        const [movements] = await db.query(query, params);

        res.json({ success: true, data: movements });
    } catch (error) {
        console.error('Get movements error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch movements' });
    }
});

// Get movement statistics
router.get('/statistics', authenticate, async (req, res) => {
    try {
        const { start_date, end_date, product_id, warehouse_id } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (start_date) {
            whereClause += ' AND DATE(sm.movement_date) >= ?';
            params.push(start_date);
        }

        if (end_date) {
            whereClause += ' AND DATE(sm.movement_date) <= ?';
            params.push(end_date);
        }

        if (product_id) {
            whereClause += ' AND sm.product_id = ?';
            params.push(product_id);
        }

        if (warehouse_id) {
            whereClause += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            params.push(warehouse_id, warehouse_id);
        }

        const [stats] = await db.query(
            `SELECT 
              sm.movement_type,
              COUNT(*) as movement_count,
              SUM(sm.quantity) as total_quantity,
              SUM(sm.quantity * COALESCE(sm.unit_cost, 0)) as total_value
       FROM stock_movements sm
       LEFT JOIN locations l_from ON sm.from_location_id = l_from.id
       LEFT JOIN locations l_to ON sm.to_location_id = l_to.id
       ${whereClause}
       GROUP BY sm.movement_type`,
            params
        );

        res.json({ success: true, data: stats });
    } catch (error) {
        console.error('Get movement statistics error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch statistics' });
    }
});

module.exports = router;

