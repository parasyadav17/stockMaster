import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    CircularProgress,
    Alert
} from '@mui/material';
import api from '../services/api';

export default function Settings() {
    const [settings, setSettings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            setLoading(true);
            const response = await api.get('/settings');
            setSettings(response.data.data);
        } catch (err) {
            setError('Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Settings
            </Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Paper sx={{ p: 2 }}>
                <Typography variant="body1" color="textSecondary">
                    Settings management (Admin/Manager only)
                </Typography>
                {settings.length > 0 && (
                    <Box component="ul" sx={{ mt: 2 }}>
                        {settings.map((setting) => (
                            <li key={setting.key}>
                                <strong>{setting.key}:</strong> {String(setting.value)}
                            </li>
                        ))}
                    </Box>
                )}
            </Paper>
        </Box>
    );
}

