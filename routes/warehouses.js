const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

const router = express.Router();

// Get all warehouses
router.get('/', authenticate, async (req, res) => {
    try {
        const { is_active } = req.query;

        let whereClause = '';
        const params = [];

        if (is_active !== undefined) {
            whereClause = 'WHERE w.is_active = ?';
            params.push(is_active === 'true');
        }

        let query = `SELECT w.*, 
              COALESCE(COUNT(DISTINCT l.id), 0) as location_count,
              COALESCE(COUNT(DISTINCT si.product_id), 0) as product_count
       FROM warehouses w
       LEFT JOIN locations l ON w.id = l.warehouse_id AND l.is_active = TRUE
       LEFT JOIN stock_inventory si ON l.id = si.location_id`;
       
        if (whereClause) {
            query += ` ${whereClause}`;
        }
        
        query += ` GROUP BY w.id ORDER BY w.name ASC`;
        
        const [warehouses] = await db.query(query, params);

        res.json({ success: true, data: warehouses || [] });
    } catch (error) {
        console.error('Get warehouses error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch warehouses' });
    }
});

// Get single warehouse with locations
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [warehouses] = await db.query('SELECT * FROM warehouses WHERE id = ?', [id]);
        if (warehouses.length === 0) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        const [locations] = await db.query(
            'SELECT * FROM locations WHERE warehouse_id = ? AND is_active = TRUE ORDER BY name ASC',
            [id]
        );

        res.json({
            success: true,
            data: {
                ...warehouses[0],
                locations
            }
        });
    } catch (error) {
        console.error('Get warehouse error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch warehouse' });
    }
});

// Create warehouse (Admin only)
router.post('/', authenticate, requirePermission('warehouses.create'), [
    body('name').notEmpty().withMessage('Warehouse name required'),
    body('short_code').notEmpty().withMessage('Short code required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { name, short_code, address, contact_person, contact_phone, contact_email } = req.body;

        // Check if short_code already exists
        const [existing] = await db.query('SELECT id FROM warehouses WHERE short_code = ?', [short_code]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Short code already exists' });
        }

        const [result] = await db.query(
            `INSERT INTO warehouses (name, short_code, address, contact_person, contact_phone, contact_email, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, short_code, address || null, contact_person || null, contact_phone || null, contact_email || null, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'Warehouse created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Create warehouse error:', error);
        res.status(500).json({ success: false, message: 'Failed to create warehouse' });
    }
});

// Update warehouse (Admin only)
router.put('/:id', authenticate, requirePermission('warehouses.update'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, contact_person, contact_phone, contact_email, is_active } = req.body;

        const [result] = await db.query(
            `UPDATE warehouses SET
       name = COALESCE(?, name),
       address = COALESCE(?, address),
       contact_person = COALESCE(?, contact_person),
       contact_phone = COALESCE(?, contact_phone),
       contact_email = COALESCE(?, contact_email),
       is_active = COALESCE(?, is_active)
       WHERE id = ?`,
            [name, address, contact_person, contact_phone, contact_email, is_active, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Warehouse not found' });
        }

        res.json({ success: true, message: 'Warehouse updated successfully' });
    } catch (error) {
        console.error('Update warehouse error:', error);
        res.status(500).json({ success: false, message: 'Failed to update warehouse' });
    }
});

module.exports = router;

