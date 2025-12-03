const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

const router = express.Router();

// Get all locations
router.get('/', authenticate, async (req, res) => {
    try {
        const { warehouse_id, is_active } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (warehouse_id) {
            whereClause += ' AND l.warehouse_id = ?';
            params.push(warehouse_id);
        }

        if (is_active !== undefined) {
            whereClause += ' AND l.is_active = ?';
            params.push(is_active === 'true');
        }

        const [locations] = await db.query(
            `SELECT l.*, w.name as warehouse_name, w.short_code as warehouse_code
       FROM locations l
       JOIN warehouses w ON l.warehouse_id = w.id
       ${whereClause}
       ORDER BY w.name, l.name ASC`,
            params
        );

        res.json({ success: true, data: locations });
    } catch (error) {
        console.error('Get locations error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch locations' });
    }
});

// Get single location
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [locations] = await db.query(
            `SELECT l.*, w.name as warehouse_name, w.short_code as warehouse_code
       FROM locations l
       JOIN warehouses w ON l.warehouse_id = w.id
       WHERE l.id = ?`,
            [id]
        );

        if (locations.length === 0) {
            return res.status(404).json({ success: false, message: 'Location not found' });
        }

        res.json({ success: true, data: locations[0] });
    } catch (error) {
        console.error('Get location error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch location' });
    }
});

// Create location (Admin only)
router.post('/', authenticate, requirePermission('locations.create'), [
    body('name').notEmpty().withMessage('Location name required'),
    body('short_code').notEmpty().withMessage('Short code required'),
    body('warehouse_id').isInt().withMessage('Valid warehouse ID required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { name, short_code, warehouse_id, location_type, parent_location_id } = req.body;

        // Check if short_code already exists for this warehouse
        const [existing] = await db.query(
            'SELECT id FROM locations WHERE warehouse_id = ? AND short_code = ?',
            [warehouse_id, short_code]
        );
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Short code already exists for this warehouse' });
        }

        const [result] = await db.query(
            `INSERT INTO locations (name, short_code, warehouse_id, location_type, parent_location_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [name, short_code, warehouse_id, location_type || 'other', parent_location_id || null, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'Location created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Create location error:', error);
        res.status(500).json({ success: false, message: 'Failed to create location' });
    }
});

// Update location
router.put('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, location_type, parent_location_id, is_active } = req.body;

        const [result] = await db.query(
            `UPDATE locations SET
       name = COALESCE(?, name),
       location_type = COALESCE(?, location_type),
       parent_location_id = COALESCE(?, parent_location_id),
       is_active = COALESCE(?, is_active)
       WHERE id = ?`,
            [name, location_type, parent_location_id, is_active, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Location not found' });
        }

        res.json({ success: true, message: 'Location updated successfully' });
    } catch (error) {
        console.error('Update location error:', error);
        res.status(500).json({ success: false, message: 'Failed to update location' });
    }
});

module.exports = router;

