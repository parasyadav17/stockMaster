const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const otpService = require('../services/otpService');

const router = express.Router();

// Register new user (always defaults to 'staff' role - admin can change later)
router.post('/register', [
    body('login_id').trim().isLength({ min: 3 }).withMessage('Login ID must be at least 3 characters'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { login_id, email, password, full_name } = req.body;
        
        // All new registrations default to 'staff' role
        const role = 'staff';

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

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user with role
        const [result] = await db.query(
            'INSERT INTO users (login_id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [login_id, email, passwordHash, full_name || null, role || 'staff']
        );

        // Get the created user with role
        const [newUsers] = await db.query(
            'SELECT id, login_id, email, full_name, role FROM users WHERE id = ?',
            [result.insertId]
        );
        const newUser = newUsers[0];

        // Generate token
        const token = jwt.sign(
            { userId: result.insertId, login_id, email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                id: newUser.id,
                login_id: newUser.login_id,
                email: newUser.email,
                full_name: newUser.full_name,
                role: newUser.role
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
    }
});

// Login
router.post('/login', [
    body('login_id').notEmpty().withMessage('Login ID required'),
    body('password').notEmpty().withMessage('Password required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { login_id, password } = req.body;

        // Find user
        const [users] = await db.query(
            'SELECT id, login_id, email, password_hash, full_name, role, is_active FROM users WHERE login_id = ?',
            [login_id]
        );

        if (users.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const user = users[0];

        if (!user.is_active) {
            return res.status(401).json({ success: false, message: 'Account is inactive' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // Update last login
        await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

        // Generate token
        const token = jwt.sign(
            { userId: user.id, login_id: user.login_id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                login_id: user.login_id,
                email: user.email,
                full_name: user.full_name,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Login failed', error: error.message });
    }
});

// Request password reset OTP
router.post('/forgot-password', [
    body('email').isEmail().withMessage('Valid email required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { email } = req.body;

        const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            // Don't reveal if email exists for security
            return res.json({
                success: true,
                message: 'If email exists, OTP has been sent'
            });
        }

        const userId = users[0].id;
        await otpService.sendOTP(userId, 'password_reset', email);

        res.json({
            success: true,
            message: 'OTP sent to your email'
        });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({ success: false, message: 'Failed to send OTP' });
    }
});

// Verify OTP and reset password
router.post('/reset-password', [
    body('email').isEmail().withMessage('Valid email required'),
    body('otp').notEmpty().withMessage('OTP required'),
    body('new_password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { email, otp, new_password } = req.body;

        const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const userId = users[0].id;
        const isValid = await otpService.verifyOTP(userId, otp, 'password_reset');

        if (!isValid) {
            return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
        }

        // Update password
        const passwordHash = await bcrypt.hash(new_password, 10);
        await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);

        res.json({ success: true, message: 'Password reset successfully' });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ success: false, message: 'Password reset failed' });
    }
});

// Get current user profile
router.get('/me', authenticate, async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, login_id, email, full_name, role, last_login, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        res.json({ success: true, user: users[0] });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ success: false, message: 'Failed to get profile' });
    }
});

module.exports = router;

