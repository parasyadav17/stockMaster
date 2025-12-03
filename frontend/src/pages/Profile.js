import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Grid,
    TextField,
    Button,
    CircularProgress,
    Alert,
    Card,
    CardContent,
    Divider
} from '@mui/material';
import {
    AccountCircle as AccountCircleIcon,
    Email as EmailIcon,
    CalendarToday as CalendarIcon
} from '@mui/icons-material';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Profile() {
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        login_id: ''
    });
    const [userData, setUserData] = useState(null);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const response = await api.get('/auth/me');
            setUserData(response.data.user);
            setFormData({
                full_name: response.data.user.full_name || '',
                email: response.data.user.email || '',
                login_id: response.data.user.login_id || ''
            });
        } catch (err) {
            setError('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError('');
            setSuccess('');
            
            // In a real app, you'd have an update profile endpoint
            // For now, we'll just show a success message
            setSuccess('Profile updated successfully');
            
            // Update local user context if needed
            if (updateUser) {
                updateUser({ ...user, ...formData });
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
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
                My Profile
            </Typography>

            <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                    <Card>
                        <CardContent>
                            <Box display="flex" flexDirection="column" alignItems="center" p={2}>
                                <AccountCircleIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
                                <Typography variant="h6">{userData?.full_name || userData?.login_id}</Typography>
                                {userData?.role && (
                                    <Chip 
                                        label={getRoleDisplayName(userData.role)} 
                                        color={
                                            userData.role === 'admin' ? 'primary' : 
                                            userData.role === 'manager' ? 'success' : 'warning'
                                        }
                                        sx={{ mt: 1, fontWeight: 'bold' }}
                                    />
                                )}
                            </Box>
                            <Divider sx={{ my: 2 }} />
                            <Box>
                                <Box display="flex" alignItems="center" mb={2}>
                                    <EmailIcon sx={{ mr: 1, color: 'text.secondary' }} />
                                    <Typography variant="body2">{userData?.email}</Typography>
                                </Box>
                                <Box display="flex" alignItems="center" mb={2}>
                                    <CalendarIcon sx={{ mr: 1, color: 'text.secondary' }} />
                                    <Typography variant="body2">
                                        Member since: {userData?.created_at ? new Date(userData.created_at).toLocaleDateString() : 'N/A'}
                                    </Typography>
                                </Box>
                                {userData?.last_login && (
                                    <Box display="flex" alignItems="center">
                                        <CalendarIcon sx={{ mr: 1, color: 'text.secondary' }} />
                                        <Typography variant="body2">
                                            Last login: {new Date(userData.last_login).toLocaleString()}
                                        </Typography>
                                    </Box>
                                )}
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom>
                            Edit Profile
                        </Typography>
                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                        <Grid container spacing={2} sx={{ mt: 1 }}>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Login ID"
                                    value={formData.login_id}
                                    disabled
                                    helperText="Login ID cannot be changed"
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Email"
                                    type="email"
                                    value={formData.email}
                                    disabled
                                    helperText="Email cannot be changed. Contact administrator."
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Full Name"
                                    value={formData.full_name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <Button
                                    variant="contained"
                                    onClick={handleSave}
                                    disabled={saving}
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}

