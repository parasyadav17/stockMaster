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

export default function Contacts() {
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingContact, setEditingContact] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        contact_type: 'supplier',
        email: '',
        phone: '',
        address: '',
        tax_id: ''
    });

    useEffect(() => {
        fetchContacts();
    }, []);

    const fetchContacts = async () => {
        try {
            setLoading(true);
            const response = await api.get('/contacts');
            setContacts(response.data.data || []);
        } catch (err) {
            setError('Failed to load contacts');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (contact = null) => {
        if (contact) {
            setEditingContact(contact);
            setFormData({
                name: contact.name || '',
                contact_type: contact.contact_type || 'supplier',
                email: contact.email || '',
                phone: contact.phone || '',
                address: contact.address || '',
                tax_id: contact.tax_id || ''
            });
        } else {
            setEditingContact(null);
            setFormData({
                name: '',
                contact_type: 'supplier',
                email: '',
                phone: '',
                address: '',
                tax_id: ''
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingContact(null);
    };

    const handleSave = async () => {
        try {
            if (!formData.name) {
                setError('Name is required');
                return;
            }

            if (editingContact) {
                await api.put(`/contacts/${editingContact.id}`, formData);
            } else {
                await api.post('/contacts', formData);
            }
            
            handleCloseDialog();
            fetchContacts();
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save contact');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this contact?')) {
            try {
                await api.put(`/contacts/${id}`, { is_active: false });
                fetchContacts();
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to delete contact');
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
                <Typography variant="h4">Contacts</Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                    Add Contact
                </Button>
            </Box>
            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Address</TableCell>
                            <TableCell>Tax ID</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {contacts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} align="center">
                                    <Typography color="textSecondary">No contacts found</Typography>
                                </TableCell>
                            </TableRow>
                        ) : (
                            contacts.map((contact) => (
                                <TableRow key={contact.id}>
                                    <TableCell>{contact.name}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={contact.contact_type}
                                            size="small"
                                            color={
                                                contact.contact_type === 'supplier' ? 'primary' :
                                                contact.contact_type === 'customer' ? 'success' :
                                                contact.contact_type === 'vendor' ? 'warning' : 'default'
                                            }
                                        />
                                    </TableCell>
                                    <TableCell>{contact.email || '-'}</TableCell>
                                    <TableCell>{contact.phone || '-'}</TableCell>
                                    <TableCell>{contact.address || '-'}</TableCell>
                                    <TableCell>{contact.tax_id || '-'}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={contact.is_active ? 'Active' : 'Inactive'}
                                            color={contact.is_active ? 'success' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" onClick={() => handleOpenDialog(contact)}>
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleDelete(contact.id)}>
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Contact Form Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                <DialogTitle>{editingContact ? 'Edit Contact' : 'New Contact'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Contact Name"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth required>
                                <InputLabel>Contact Type</InputLabel>
                                <Select
                                    value={formData.contact_type}
                                    label="Contact Type"
                                    onChange={(e) => setFormData(prev => ({ ...prev, contact_type: e.target.value }))}
                                >
                                    <MenuItem value="supplier">Supplier</MenuItem>
                                    <MenuItem value="customer">Customer</MenuItem>
                                    <MenuItem value="vendor">Vendor</MenuItem>
                                    <MenuItem value="internal">Internal</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Phone"
                                value={formData.phone}
                                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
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
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Tax ID"
                                value={formData.tax_id}
                                onChange={(e) => setFormData(prev => ({ ...prev, tax_id: e.target.value }))}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained">
                        {editingContact ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
