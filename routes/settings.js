const express = require('express');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Get all settings
router.get('/', authenticate, authorize('admin', 'manager'), async (req, res) => {
    try {
        const [settings] = await db.query('SELECT * FROM system_settings ORDER BY setting_key ASC');

        // Convert values based on type
        const formattedSettings = settings.map(setting => {
            let value = setting.setting_value;
            if (setting.setting_type === 'number') {
                value = parseFloat(value);
            } else if (setting.setting_type === 'boolean') {
                value = value === 'true';
            } else if (setting.setting_type === 'json') {
                try {
                    value = JSON.parse(value);
                } catch (e) {
                    value = value;
                }
            }
            return {
                key: setting.setting_key,
                value,
                type: setting.setting_type,
                description: setting.description
            };
        });

        res.json({ success: true, data: formattedSettings });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch settings' });
    }
});

// Get single setting
router.get('/:key', authenticate, async (req, res) => {
    try {
        const { key } = req.params;
        const [settings] = await db.query(
            'SELECT * FROM system_settings WHERE setting_key = ?',
            [key]
        );

        if (settings.length === 0) {
            return res.status(404).json({ success: false, message: 'Setting not found' });
        }

        const setting = settings[0];
        let value = setting.setting_value;

        if (setting.setting_type === 'number') {
            value = parseFloat(value);
        } else if (setting.setting_type === 'boolean') {
            value = value === 'true';
        } else if (setting.setting_type === 'json') {
            try {
                value = JSON.parse(value);
            } catch (e) {
                value = value;
            }
        }

        res.json({ success: true, data: { key: setting.setting_key, value, type: setting.setting_type } });
    } catch (error) {
        console.error('Get setting error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch setting' });
    }
});

// Update setting
router.put('/:key', authenticate, authorize('admin', 'manager'), async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;

        // Get setting type
        const [settings] = await db.query(
            'SELECT setting_type FROM system_settings WHERE setting_key = ?',
            [key]
        );

        if (settings.length === 0) {
            return res.status(404).json({ success: false, message: 'Setting not found' });
        }

        const settingType = settings[0].setting_type;
        let settingValue = value;

        // Convert value to string based on type
        if (settingType === 'json') {
            settingValue = JSON.stringify(value);
        } else {
            settingValue = String(value);
        }

        await db.query(
            'UPDATE system_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?',
            [settingValue, req.user.id, key]
        );

        res.json({ success: true, message: 'Setting updated successfully' });
    } catch (error) {
        console.error('Update setting error:', error);
        res.status(500).json({ success: false, message: 'Failed to update setting' });
    }
});

module.exports = router;

