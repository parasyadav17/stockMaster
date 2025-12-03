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
    Grid,
    Chip
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon
} from '@mui/icons-material';
import api from '../services/api';

export default function Locations() {
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingLocation, setEditingLocation] = useState(null);
    const [warehouses, setWarehouses] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        short_code: '',
        warehouse_id: '',
        location_type: 'other',
        parent_location_id: ''
    });

    useEffect(() => {
        fetchLocations();
        fetchWarehouses();
    }, []);

    const fetchLocations = async () => {
        try {
            setLoading(true);
            const response = await api.get('/locations');
            setLocations(response.data.data || []);
        } catch (err) {
            setError('Failed to load locations');
        } finally {
            setLoading(false);
        }
    };

    const fetchWarehouses = async () => {
        try {
            const response = await api.get('/warehouses?is_active=true');
            setWarehouses(response.data.data || []);
        } catch (err) {
            console.error('Failed to load warehouses:', err);
        }
    };

    const handleOpenDialog = (location = null) => {
        if (location) {
            setEditingLocation(location);
            setFormData({
                name: location.name || '',
                short_code: location.short_code || '',
                warehouse_id: location.warehouse_id || '',
                location_type: location.location_type || 'other',
                parent_location_id: location.parent_location_id || ''
            });
        } else {
            setEditingLocation(null);
            setFormData({
                name: '',
                short_code: '',
                warehouse_id: '',
                location_type: 'other',
                parent_location_id: ''
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingLocation(null);
    };

    const handleSave = async () => {
        try {
            if (!formData.name || !formData.short_code || !formData.warehouse_id) {
                setError('Name, Short Code, and Warehouse are required');
                return;
            }

            if (editingLocation) {
                await api.put(`/locations/${editingLocation.id}`, formData);
            } else {
                await api.post('/locations', formData);
            }
            
            handleCloseDialog();
            fetchLocations();
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save location');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this location?')) {
            try {
                await api.put(`/locations/${id}`, { is_active: false });
                fetchLocations();
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to delete location');
            }
        }
    };

    const availableParentLocations = locations.filter(
        loc => loc.id !== editingLocation?.id && loc.warehouse_id === formData.warehouse_id
    );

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
                <Typography variant="h4">Locations</Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                    Add Location
                </Button>
            </Box>
            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Code</TableCell>
                            <TableCell>Warehouse</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {locations.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} align="center">
                                    <Typography color="textSecondary">No locations found</Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            locations.map((location) => (
                                <TableRow key={location.id}>
                                    <TableCell>{location.name}</TableCell>
                                    <TableCell>{location.short_code}</TableCell>
                                    <TableCell>{location.warehouse_name}</TableCell>
                                    <TableCell>{location.location_type}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={location.is_active ? 'Active' : 'Inactive'}
                                            color={location.is_active ? 'success' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" onClick={() => handleOpenDialog(location)}>
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleDelete(location.id)}>
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Location Form Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                <DialogTitle>{editingLocation ? 'Edit Location' : 'New Location'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth required>
                                <InputLabel>Warehouse</InputLabel>
                                <Select
                                    value={formData.warehouse_id}
                                    label="Warehouse"
                                    onChange={(e) => setFormData(prev => ({ ...prev, warehouse_id: e.target.value, parent_location_id: '' }))}
                                    disabled={!!editingLocation}
                                >
                                    <MenuItem value="">Select Warehouse</MenuItem>
                                    {warehouses.map((wh) => (
                                        <MenuItem key={wh.id} value={wh.id}>
                                            {wh.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Location Name"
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
                                disabled={!!editingLocation}
                                helperText="Unique code within warehouse"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Location Type</InputLabel>
                                <Select
                                    value={formData.location_type}
                                    label="Location Type"
                                    onChange={(e) => setFormData(prev => ({ ...prev, location_type: e.target.value }))}
                                >
                                    <MenuItem value="rack">Rack</MenuItem>
                                    <MenuItem value="shelf">Shelf</MenuItem>
                                    <MenuItem value="room">Room</MenuItem>
                                    <MenuItem value="zone">Zone</MenuItem>
                                    <MenuItem value="other">Other</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        {formData.warehouse_id && (
                            <Grid item xs={12}>
                                <FormControl fullWidth>
                                    <InputLabel>Parent Location (Optional)</InputLabel>
                                    <Select
                                        value={formData.parent_location_id}
                                        label="Parent Location (Optional)"
                                        onChange={(e) => setFormData(prev => ({ ...prev, parent_location_id: e.target.value }))}
                                    >
                                        <MenuItem value="">None</MenuItem>
                                        {availableParentLocations.map((loc) => (
                                            <MenuItem key={loc.id} value={loc.id}>
                                                {loc.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                        )}
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained">
                        {editingLocation ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
