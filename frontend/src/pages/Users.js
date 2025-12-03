import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    IconButton,
    Chip,
    Switch,
    FormControlLabel,
    Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Refresh as RefreshIcon
} from '@mui/icons-material';
import api from '../services/api';
import { usePermissions } from '../hooks/usePermissions';
import { getRoleDisplayName } from '../utils/permissions';

export default function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({
        login_id: '',
        email: '',
        full_name: '',
        role: 'staff',
        is_active: true,
        password: ''
    });
    const { can } = usePermissions();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError('');
            const response = await api.get('/users');
            setUsers(response.data.data || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load users');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (user = null) => {
        if (user) {
            setEditingUser(user);
            setFormData({
                login_id: user.login_id,
                email: user.email,
                full_name: user.full_name || '',
                role: user.role,
                is_active: user.is_active,
                password: '' // Don't show password when editing
            });
        } else {
            setEditingUser(null);
            setFormData({
                login_id: '',
                email: '',
                full_name: '',
                role: 'staff',
                is_active: true,
                password: ''
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingUser(null);
        setError('');
    };

    const handleSave = async () => {
        try {
            setError('');
            
            if (editingUser) {
                // Update user
                await api.put(`/users/${editingUser.id}`, formData);
            } else {
                // Create user - password is required for new users
                if (!formData.password || formData.password.length < 6) {
                    setError('Password is required and must be at least 6 characters');
                    return;
                }
                await api.post('/users', {
                    ...formData,
                    password: formData.password
                });
            }
            
            handleCloseDialog();
            fetchUsers();
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to save user');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to deactivate this user?')) {
            try {
                await api.delete(`/users/${id}`);
                fetchUsers();
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to delete user');
            }
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'admin': return 'primary';
            case 'manager': return 'success';
            case 'staff': return 'warning';
            default: return 'default';
        }
    };

    if (loading && users.length === 0) {
        return (
            <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h4">User Management</Typography>
                <Box display="flex" gap={1}>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchUsers}
                    >
                        Refresh
                    </Button>
                    {can('users.create') && (
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                            Add User
                        </Button>
                    )}
                </Box>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Login ID</TableCell>
                            <TableCell>Full Name</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Role</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Last Login</TableCell>
                            <TableCell>Created</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {users.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center">
                                    <Typography color="textSecondary">No users found</Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            users.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell>{user.login_id}</TableCell>
                                    <TableCell>{user.full_name || '-'}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={getRoleDisplayName(user.role)}
                                            color={getRoleColor(user.role)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={user.is_active ? 'Active' : 'Inactive'}
                                            color={user.is_active ? 'success' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {user.last_login
                                            ? new Date(user.last_login).toLocaleString()
                                            : 'Never'}
                                    </TableCell>
                                    <TableCell>
                                        {user.created_at
                                            ? new Date(user.created_at).toLocaleDateString()
                                            : '-'}
                                    </TableCell>
                                    <TableCell align="right">
                                        {can('users.update') && (
                                            <Tooltip title="Edit User">
                                                <IconButton size="small" onClick={() => handleOpenDialog(user)}>
                                                    <EditIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {can('users.delete') && (
                                            <Tooltip title="Deactivate User">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleDelete(user.id)}
                                                    disabled={!user.is_active}
                                                >
                                                    <DeleteIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Add/Edit User Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
                <DialogContent>
                    <Box sx={{ pt: 2 }}>
                        {!editingUser && (
                            <TextField
                                fullWidth
                                label="Login ID"
                                value={formData.login_id}
                                onChange={(e) => setFormData({ ...formData, login_id: e.target.value })}
                                margin="normal"
                                required
                            />
                        )}
                        {!editingUser && (
                            <TextField
                                fullWidth
                                label="Password"
                                type="password"
                                value={formData.password || ''}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                margin="normal"
                                required={!editingUser}
                                helperText={!editingUser ? "Minimum 6 characters" : "Leave blank to keep current password"}
                            />
                        )}
                        <TextField
                            fullWidth
                            label="Email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            margin="normal"
                            required
                        />
                        <TextField
                            fullWidth
                            label="Full Name"
                            value={formData.full_name}
                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                            margin="normal"
                        />
                        <FormControl fullWidth margin="normal" required>
                            <InputLabel>Role</InputLabel>
                            <Select
                                value={formData.role}
                                label="Role"
                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            >
                                <MenuItem value="staff">
                                    <Box>
                                        <Typography variant="body1">Warehouse Staff</Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            View-only access, can update operation quantities
                                        </Typography>
                                    </Box>
                                </MenuItem>
                                <MenuItem value="manager">
                                    <Box>
                                        <Typography variant="body1">Inventory Manager</Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            Operations management, product management
                                        </Typography>
                                    </Box>
                                </MenuItem>
                                <MenuItem value="admin">
                                    <Box>
                                        <Typography variant="body1">Administrator</Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            Full system access
                                        </Typography>
                                    </Box>
                                </MenuItem>
                            </Select>
                        </FormControl>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={formData.is_active}
                                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                                />
                            }
                            label="Active"
                            sx={{ mt: 2 }}
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained">
                        {editingUser ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

