const express = require('express');
const { body, validationResult, query } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

const router = express.Router();

// Get all products with filters
router.get('/', authenticate, async (req, res) => {
    try {
        const { search, category_id, is_active, location_id, warehouse_id } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (search) {
            whereClause += ' AND (p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        if (category_id) {
            whereClause += ' AND p.category_id = ?';
            params.push(category_id);
        }

        if (is_active !== undefined) {
            whereClause += ' AND p.is_active = ?';
            params.push(is_active === 'true');
        }

        let joinClause = '';
        if (location_id || warehouse_id) {
            joinClause = 'JOIN stock_inventory si ON p.id = si.product_id JOIN locations l ON si.location_id = l.id';
            if (location_id) {
                whereClause += ' AND si.location_id = ?';
                params.push(location_id);
            }
            if (warehouse_id) {
                joinClause += ' JOIN warehouses w ON l.warehouse_id = w.id';
                whereClause += ' AND w.id = ?';
                params.push(warehouse_id);
            }
        }

        const [products] = await db.query(
            `SELECT p.*, 
              pc.name as category_name,
              COALESCE(SUM(si.quantity_on_hand), 0) as total_on_hand,
              COALESCE(SUM(si.quantity_available), 0) as total_available
       FROM products p
       LEFT JOIN product_categories pc ON p.category_id = pc.id
       LEFT JOIN stock_inventory si ON p.id = si.product_id
       ${joinClause}
       ${whereClause}
       GROUP BY p.id
       ORDER BY p.name ASC`,
            params
        );

        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch products' });
    }
});

// Get single product with stock details
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [products] = await db.query(
            `SELECT p.*, pc.name as category_name
       FROM products p
       LEFT JOIN product_categories pc ON p.category_id = pc.id
       WHERE p.id = ?`,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        // Get stock by location
        const [stock] = await db.query(
            `SELECT si.*, l.name as location_name, l.short_code as location_code,
              w.name as warehouse_name, w.short_code as warehouse_code
       FROM stock_inventory si
       JOIN locations l ON si.location_id = l.id
       JOIN warehouses w ON l.warehouse_id = w.id
       WHERE si.product_id = ?
       ORDER BY w.name, l.name`,
            [id]
        );

        res.json({
            success: true,
            data: {
                ...products[0],
                stock_locations: stock
            }
        });
    } catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch product' });
    }
});

// Create product
router.post('/', authenticate, requirePermission('products.create'), [
    body('name').notEmpty().withMessage('Product name required'),
    body('sku').notEmpty().withMessage('SKU required'),
    body('unit_of_measure').notEmpty().withMessage('Unit of measure required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const {
            name, sku, barcode, category_id, unit_of_measure, description,
            per_unit_cost, selling_price, reorder_level, reorder_quantity,
            min_stock_level, max_stock_level
        } = req.body;

        // Check if SKU already exists
        const [existing] = await db.query('SELECT id FROM products WHERE sku = ?', [sku]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'SKU already exists' });
        }

        const [result] = await db.query(
            `INSERT INTO products 
       (name, sku, barcode, category_id, unit_of_measure, description,
        per_unit_cost, selling_price, reorder_level, reorder_quantity,
        min_stock_level, max_stock_level, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name, sku, barcode || null, category_id || null, unit_of_measure,
                description || null, per_unit_cost || 0, selling_price || null,
                reorder_level || 0, reorder_quantity || 0, min_stock_level || 0,
                max_stock_level || null, req.user.id
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ success: false, message: 'Failed to create product' });
    }
});

// Update product
router.put('/:id', authenticate, requirePermission('products.update'), async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name, barcode, category_id, unit_of_measure, description,
            per_unit_cost, selling_price, reorder_level, reorder_quantity,
            min_stock_level, max_stock_level, is_active
        } = req.body;

        const [result] = await db.query(
            `UPDATE products SET
       name = COALESCE(?, name),
       barcode = COALESCE(?, barcode),
       category_id = COALESCE(?, category_id),
       unit_of_measure = COALESCE(?, unit_of_measure),
       description = COALESCE(?, description),
       per_unit_cost = COALESCE(?, per_unit_cost),
       selling_price = COALESCE(?, selling_price),
       reorder_level = COALESCE(?, reorder_level),
       reorder_quantity = COALESCE(?, reorder_quantity),
       min_stock_level = COALESCE(?, min_stock_level),
       max_stock_level = COALESCE(?, max_stock_level),
       is_active = COALESCE(?, is_active)
       WHERE id = ?`,
            [
                name, barcode, category_id, unit_of_measure, description,
                per_unit_cost, selling_price, reorder_level, reorder_quantity,
                min_stock_level, max_stock_level, is_active, id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        res.json({ success: true, message: 'Product updated successfully' });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ success: false, message: 'Failed to update product' });
    }
});

// Get product categories
router.get('/categories/list', authenticate, async (req, res) => {
    try {
        const [categories] = await db.query(
            'SELECT * FROM product_categories WHERE is_active = TRUE ORDER BY name ASC'
        );
        res.json({ success: true, data: categories });
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch categories' });
    }
});

module.exports = router;

