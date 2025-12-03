const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

const router = express.Router();

// Get all users (Admin only)
router.get('/', authenticate, requirePermission('users.read'), async (req, res) => {
    try {
        const { role, is_active, search } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (role) {
            whereClause += ' AND role = ?';
            params.push(role);
        }

        if (is_active !== undefined) {
            whereClause += ' AND is_active = ?';
            params.push(is_active === 'true');
        }

        if (search) {
            whereClause += ' AND (login_id LIKE ? OR email LIKE ? OR full_name LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        const [users] = await db.query(
            `SELECT id, login_id, email, full_name, role, is_active, last_login, created_at
       FROM users
       ${whereClause}
       ORDER BY created_at DESC`,
            params
        );

        res.json({ success: true, data: users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch users' });
    }
});

// Get single user
router.get('/:id', authenticate, requirePermission('users.read'), async (req, res) => {
    try {
        const { id } = req.params;

        const [users] = await db.query(
            'SELECT id, login_id, email, full_name, role, is_active, last_login, created_at FROM users WHERE id = ?',
            [id]
        );

        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        res.json({ success: true, data: users[0] });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch user' });
    }
});

// Create user (Admin only)
router.post('/', authenticate, requirePermission('users.create'), [
    body('login_id').trim().isLength({ min: 3 }).withMessage('Login ID must be at least 3 characters'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['admin', 'manager', 'staff']).withMessage('Valid role required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { login_id, email, password, full_name, role } = req.body;

        // Check if user already exists
        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE login_id = ? OR email = ?',
            [login_id, email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this login ID or email already exists'
            });
        }

        const bcrypt = require('bcryptjs');
        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            'INSERT INTO users (login_id, email, password_hash, full_name, role, created_by) VALUES (?, ?, ?, ?, ?, ?)',
            [login_id, email, passwordHash, full_name || null, role, req.user.id]
        );

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: { id: result.insertId }
        });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ success: false, message: 'Failed to create user' });
    }
});

// Update user (Admin only)
router.put('/:id', authenticate, requirePermission('users.update'), [
    body('role').optional().isIn(['admin', 'manager', 'staff']).withMessage('Valid role required'),
    body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { id } = req.params;
        const { full_name, email, role, is_active } = req.body;

        // Check if user exists
        const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Build update query dynamically
        const updates = [];
        const params = [];

        if (full_name !== undefined) {
            updates.push('full_name = ?');
            params.push(full_name);
        }

        if (email !== undefined) {
            // Check if email already exists for another user
            const [existing] = await db.query('SELECT id FROM users WHERE email = ? AND id != ?', [email, id]);
            if (existing.length > 0) {
                return res.status(400).json({ success: false, message: 'Email already exists' });
            }
            updates.push('email = ?');
            params.push(email);
        }

        if (role !== undefined) {
            updates.push('role = ?');
            params.push(role);
        }

        if (is_active !== undefined) {
            updates.push('is_active = ?');
            params.push(is_active);
        }

        if (updates.length === 0) {
            return res.status(400).json({ success: false, message: 'No fields to update' });
        }

        params.push(id);

        await db.query(
            `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
            params
        );

        res.json({ success: true, message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ success: false, message: 'Failed to update user' });
    }
});

// Delete user (Admin only - soft delete by setting is_active to false)
router.delete('/:id', authenticate, requirePermission('users.delete'), async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent deleting yourself
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
        }

        const [users] = await db.query('SELECT id FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Soft delete
        await db.query('UPDATE users SET is_active = FALSE WHERE id = ?', [id]);

        res.json({ success: true, message: 'User deactivated successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete user' });
    }
});

module.exports = router;

