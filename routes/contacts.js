const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

const router = express.Router();

// Get all contacts
router.get('/', authenticate, async (req, res) => {
    try {
        const { contact_type, search, is_active } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (contact_type) {
            whereClause += ' AND contact_type = ?';
            params.push(contact_type);
        }

        if (search) {
            whereClause += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        if (is_active !== undefined) {
            whereClause += ' AND is_active = ?';
            params.push(is_active === 'true');
        }

        const [contacts] = await db.query(
            `SELECT * FROM contacts ${whereClause} ORDER BY name ASC`,
            params
        );

        res.json({ success: true, data: contacts });
    } catch (error) {
        console.error('Get contacts error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch contacts' });
    }
});

// Get single contact
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const [contacts] = await db.query('SELECT * FROM contacts WHERE id = ?', [id]);
        if (contacts.length === 0) {
            return res.status(404).json({ success: false, message: 'Contact not found' });
        }

        res.json({ success: true, data: contacts[0] });
    } catch (error) {
        console.error('Get contact error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch contact' });
    }
});

// Create contact
router.post('/', authenticate, [
    body('name').notEmpty().withMessage('Contact name required'),
    body('contact_type').isIn(['supplier', 'customer', 'vendor', 'internal']).withMessage('Valid contact type required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { name, contact_type, email, phone, address, tax_id } = req.body;

        const [result] = await db.query(
            `INSERT INTO contacts (name, contact_type, email, phone, address, tax_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, contact_type, email || null, phone || null, address || null, tax_id || null, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'Contact created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Create contact error:', error);
        res.status(500).json({ success: false, message: 'Failed to create contact' });
    }
});

// Update contact
router.put('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, address, tax_id, is_active } = req.body;

        const [result] = await db.query(
            `UPDATE contacts SET
       name = COALESCE(?, name),
       email = COALESCE(?, email),
       phone = COALESCE(?, phone),
       address = COALESCE(?, address),
       tax_id = COALESCE(?, tax_id),
       is_active = COALESCE(?, is_active)
       WHERE id = ?`,
            [name, email, phone, address, tax_id, is_active, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Contact not found' });
        }

        res.json({ success: true, message: 'Contact updated successfully' });
    } catch (error) {
        console.error('Update contact error:', error);
        res.status(500).json({ success: false, message: 'Failed to update contact' });
    }
});

module.exports = router;

