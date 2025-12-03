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
    IconButton,
    Grid,
    Chip
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon
} from '@mui/icons-material';
import api from '../services/api';
import { usePermissions } from '../hooks/usePermissions';

export default function Warehouses() {
    const { can } = usePermissions();
    const [warehouses, setWarehouses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingWarehouse, setEditingWarehouse] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        short_code: '',
        address: '',
        contact_person: '',
        contact_phone: '',
        contact_email: ''
    });

    useEffect(() => {
        fetchWarehouses();
    }, []);

    const fetchWarehouses = async () => {
        try {
            setLoading(true);
            const response = await api.get('/warehouses');
            setWarehouses(response.data.data || []);
        } catch (err) {
            setError('Failed to load warehouses');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (warehouse = null) => {
        if (warehouse) {
            setEditingWarehouse(warehouse);
            setFormData({
                name: warehouse.name || '',
                short_code: warehouse.short_code || '',
                address: warehouse.address || '',
                contact_person: warehouse.contact_person || '',
                contact_phone: warehouse.contact_phone || '',
                contact_email: warehouse.contact_email || ''
            });
        } else {
            setEditingWarehouse(null);
            setFormData({
                name: '',
                short_code: '',
                address: '',
                contact_person: '',
                contact_phone: '',
                contact_email: ''
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingWarehouse(null);
    };

    const handleSave = async () => {
        try {
            if (!formData.name || !formData.short_code) {
                setError('Name and Short Code are required');
                return;
            }

            if (editingWarehouse) {
                await api.put(`/warehouses/${editingWarehouse.id}`, formData);
            } else {
                await api.post('/warehouses', formData);
            }
            
            handleCloseDialog();
            fetchWarehouses();
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save warehouse');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this warehouse?')) {
            try {
                await api.put(`/warehouses/${id}`, { is_active: false });
                fetchWarehouses();
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to delete warehouse');
            }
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
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h4">Warehouses</Typography>
                {can('warehouses.create') && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                        Add Warehouse
                    </Button>
                )}
            </Box>
            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Short Code</TableCell>
                            <TableCell>Address</TableCell>
                            <TableCell>Contact Person</TableCell>
                            <TableCell>Contact Phone</TableCell>
                            <TableCell>Contact Email</TableCell>
                            <TableCell>Locations</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {warehouses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={9} align="center">
                                    <Typography color="textSecondary">No warehouses found</Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            warehouses.map((warehouse) => (
                                <TableRow key={warehouse.id}>
                                    <TableCell>{warehouse.name}</TableCell>
                                    <TableCell>{warehouse.short_code}</TableCell>
                                    <TableCell>{warehouse.address || '-'}</TableCell>
                                    <TableCell>{warehouse.contact_person || '-'}</TableCell>
                                    <TableCell>{warehouse.contact_phone || '-'}</TableCell>
                                    <TableCell>{warehouse.contact_email || '-'}</TableCell>
                                    <TableCell>{warehouse.location_count || 0}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={warehouse.is_active ? 'Active' : 'Inactive'}
                                            color={warehouse.is_active ? 'success' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        {can('warehouses.update') && (
                                            <IconButton size="small" onClick={() => handleOpenDialog(warehouse)}>
                                                <EditIcon />
                                            </IconButton>
                                        )}
                                        {can('warehouses.delete') && (
                                            <IconButton size="small" onClick={() => handleDelete(warehouse.id)}>
                                                <DeleteIcon />
                                            </IconButton>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Warehouse Form Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                <DialogTitle>{editingWarehouse ? 'Edit Warehouse' : 'New Warehouse'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Warehouse Name"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Short Code"
                                value={formData.short_code}
                                onChange={(e) => setFormData(prev => ({ ...prev, short_code: e.target.value.toUpperCase() }))}
                                required
                                disabled={!!editingWarehouse}
                                helperText="Unique code for this warehouse (e.g., WH, WH1)"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Address"
                                multiline
                                rows={2}
                                value={formData.address}
                                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Contact Person"
                                value={formData.contact_person}
                                onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Contact Phone"
                                value={formData.contact_phone}
                                onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Contact Email"
                                type="email"
                                value={formData.contact_email}
                                onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained">
                        {editingWarehouse ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
