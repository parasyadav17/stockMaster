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
    Chip,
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
    Tabs,
    Tab,
    Grid,
    Card,
    CardContent,
    Autocomplete,
    Stepper,
    Step,
    StepLabel,
    Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
    Print as PrintIcon,
    ViewList as ViewListIcon,
    ViewModule as ViewModuleIcon,
    Search as SearchIcon,
    Clear as ClearIcon
} from '@mui/icons-material';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import PrintOperation from '../components/PrintOperation';

const OPERATION_TYPES = {
    receipt: { label: 'Receipt', prefix: 'IN', color: '#2e7d32' },
    delivery: { label: 'Delivery', color: '#d32f2f' },
    transfer: { label: 'Transfer', prefix: 'TRF', color: '#9c27b0' },
    adjustment: { label: 'Adjustment', prefix: 'ADJ', color: '#ed6c02' }
};

const STATUS_FLOW = {
    draft: { next: 'ready', label: 'Draft', color: 'default' },
    waiting: { next: 'ready', label: 'Waiting', color: 'warning' },
    ready: { next: 'done', label: 'Ready', color: 'info' },
    done: { next: null, label: 'Done', color: 'success' },
    cancelled: { next: null, label: 'Cancelled', color: 'error' }
};

export default function Operations() {
    const [operations, setOperations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'kanban'
    const [filterType, setFilterType] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingOp, setEditingOp] = useState(null);
    const [formData, setFormData] = useState({
        operation_type: 'receipt',
        from_location_id: '',
        to_location_id: '',
        contact_id: '',
        scheduled_date: '',
        notes: '',
        items: []
    });
    const [locations, setLocations] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [products, setProducts] = useState([]);
    const [newItem, setNewItem] = useState({ product_id: '', quantity: '', unit_cost: '' });
    const [printOperationId, setPrintOperationId] = useState(null);
    const { user } = useAuth();
    const { can } = usePermissions();

    useEffect(() => {
        fetchOperations();
        fetchInitialData();
    }, [filterType]);

    const fetchInitialData = async () => {
        try {
            const [locationsRes, contactsRes, productsRes] = await Promise.all([
                api.get('/locations?is_active=true'),
                api.get('/contacts?is_active=true'),
                api.get('/products?is_active=true')
            ]);
            setLocations(locationsRes.data.data || []);
            setContacts(contactsRes.data.data || []);
            setProducts(productsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load initial data:', err);
        }
    };

    const fetchOperations = async () => {
        try {
            setLoading(true);
            setError('');
            const params = new URLSearchParams();
            if (filterType !== 'all') params.append('operation_type', filterType);
            if (searchTerm) params.append('search', searchTerm);
            
            const response = await api.get(`/operations?${params.toString()}`);
            setOperations(response.data.data || []);
        } catch (err) {
            console.error('Operations fetch error:', err);
            setError(err.response?.data?.message || 'Failed to load operations');
            setOperations([]);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDialog = (operation = null) => {
        if (operation) {
            setEditingOp(operation);
            setFormData({
                operation_type: operation.operation_type,
                from_location_id: operation.from_location_id || '',
                to_location_id: operation.to_location_id || '',
                contact_id: operation.contact_id || '',
                scheduled_date: operation.scheduled_date || '',
                notes: operation.notes || '',
                items: operation.items || []
            });
        } else {
            setEditingOp(null);
            setFormData({
                operation_type: 'receipt',
                from_location_id: '',
                to_location_id: '',
                contact_id: '',
                scheduled_date: '',
                notes: '',
                items: []
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingOp(null);
        setNewItem({ product_id: '', quantity: '', unit_cost: '' });
    };

    const handleSaveOperation = async () => {
        try {
            setError(''); // Clear previous errors
            
            if (formData.items.length === 0) {
                setError('Please add at least one product');
                return;
            }

            // Validate required fields based on operation type
            if (formData.operation_type === 'receipt' && !formData.to_location_id) {
                setError('Please select a destination location for receipt');
                return;
            }
            
            if ((formData.operation_type === 'delivery' || formData.operation_type === 'transfer') && !formData.from_location_id) {
                setError('Please select a source location for ' + formData.operation_type);
                return;
            }

            // Prepare payload with proper null handling (convert empty strings to null)
            const payload = {
                operation_type: formData.operation_type,
                from_location_id: formData.from_location_id && formData.from_location_id !== '' ? parseInt(formData.from_location_id) : null,
                to_location_id: formData.to_location_id && formData.to_location_id !== '' ? parseInt(formData.to_location_id) : null,
                contact_id: formData.contact_id && formData.contact_id !== '' ? parseInt(formData.contact_id) : null,
                scheduled_date: formData.scheduled_date && formData.scheduled_date !== '' ? formData.scheduled_date : null,
                notes: formData.notes && formData.notes !== '' ? formData.notes : null,
                items: formData.items.map(item => ({
                    product_id: parseInt(item.product_id),
                    quantity: parseFloat(item.quantity),
                    unit_cost: item.unit_cost && item.unit_cost !== '' ? parseFloat(item.unit_cost) : null,
                    notes: item.notes && item.notes !== '' ? item.notes : null
                }))
            };

            if (editingOp) {
                await api.put(`/operations/${editingOp.id}`, payload);
            } else {
                await api.post('/operations', payload);
            }
            
            handleCloseDialog();
            fetchOperations();
        } catch (err) {
            console.error('Save operation error:', err);
            const errorMessage = err.response?.data?.message || err.response?.data?.error || 'Failed to save operation';
            setError(errorMessage);
        }
    };

    const handleAddItem = () => {
        if (!newItem.product_id || !newItem.quantity) {
            setError('Please select product and enter quantity');
            return;
        }
        const product = products.find(p => p.id === parseInt(newItem.product_id));
        setFormData(prev => ({
            ...prev,
            items: [...prev.items, {
                ...newItem,
                product_name: product?.name,
                product_sku: product?.sku
            }]
        }));
        setNewItem({ product_id: '', quantity: '', unit_cost: '' });
    };

    const handleRemoveItem = (index) => {
        setFormData(prev => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));
    };

    const handleValidate = async (id) => {
        try {
            await api.post(`/operations/${id}/validate`);
            fetchOperations();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to validate operation');
        }
    };

    const handleComplete = async (id) => {
        try {
            await api.post(`/operations/${id}/complete`);
            fetchOperations();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to complete operation');
        }
    };

    const handleCancel = async (id) => {
        if (window.confirm('Are you sure you want to cancel this operation?')) {
            try {
                await api.post(`/operations/${id}/cancel`);
                fetchOperations();
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to cancel operation');
            }
        }
    };

    const handlePrint = (operation) => {
        setPrintOperationId(operation.id);
    };

    const getStatusColor = (status) => {
        return STATUS_FLOW[status]?.color || 'default';
    };

    const filteredOperations = operations.filter(op => {
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            return op.reference?.toLowerCase().includes(search) ||
                   op.contact_name?.toLowerCase().includes(search);
        }
        return true;
    });

    const kanbanColumns = ['draft', 'waiting', 'ready', 'done', 'cancelled'];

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
                <Typography variant="h4">Operations</Typography>
                <Box display="flex" gap={1}>
                    <TextField
                        size="small"
                        placeholder="Search by reference or contact..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        InputProps={{
                            startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                        }}
                        sx={{ width: 300 }}
                    />
                    <Button
                        variant="outlined"
                        startIcon={viewMode === 'list' ? <ViewModuleIcon /> : <ViewListIcon />}
                        onClick={() => setViewMode(viewMode === 'list' ? 'kanban' : 'list')}
                    >
                        {viewMode === 'list' ? 'Kanban' : 'List'}
                    </Button>
                    {can('operations.create') && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenDialog()}
                        >
                            New Operation
                        </Button>
                    )}
                </Box>
            </Box>

            <Box mb={2}>
                <Tabs value={filterType} onChange={(e, v) => setFilterType(v)}>
                    <Tab label="All" value="all" />
                    <Tab label="Receipts" value="receipt" />
                    <Tab label="Deliveries" value="delivery" />
                    <Tab label="Transfers" value="transfer" />
                    <Tab label="Adjustments" value="adjustment" />
                </Tabs>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            {operations.length === 0 && !loading ? (
                <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="h6" color="textSecondary" gutterBottom>
                        No operations found
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                        {filterType !== 'all' ? `No ${filterType} operations found.` : 'Create your first operation to get started.'}
                    </Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                        Create Operation
                    </Button>
                </Paper>
            ) : viewMode === 'list' ? (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Reference</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>From</TableCell>
                                <TableCell>To</TableCell>
                                <TableCell>Contact</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Scheduled Date</TableCell>
                                <TableCell>Items</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredOperations.map((op) => {
                                const isLate = op.scheduled_date && new Date(op.scheduled_date) < new Date() && op.status !== 'done';
                                return (
                                    <TableRow key={op.id} sx={{ bgcolor: isLate ? '#ffebee' : 'transparent' }}>
                                        <TableCell>
                                            {op.reference}
                                            {isLate && <Chip label="Late" color="error" size="small" sx={{ ml: 1 }} />}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={OPERATION_TYPES[op.operation_type]?.label || op.operation_type}
                                                size="small"
                                                sx={{ bgcolor: OPERATION_TYPES[op.operation_type]?.color, color: 'white' }}
                                            />
                                        </TableCell>
                                        <TableCell>{op.from_location_name || '-'}</TableCell>
                                        <TableCell>{op.to_location_name || '-'}</TableCell>
                                        <TableCell>{op.contact_name || '-'}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={STATUS_FLOW[op.status]?.label || op.status}
                                                color={getStatusColor(op.status)}
                                                size="small"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {op.scheduled_date ? new Date(op.scheduled_date).toLocaleDateString() : '-'}
                                        </TableCell>
                                        <TableCell>{op.item_count || 0}</TableCell>
                                        <TableCell align="right">
                                            <Tooltip title="Edit">
                                                <IconButton size="small" onClick={() => handleOpenDialog(op)}>
                                                    <EditIcon />
                                                </IconButton>
                                            </Tooltip>
                                            {op.status === 'draft' && can('operations.validate') && (
                                                <Tooltip title="Validate">
                                                    <IconButton size="small" onClick={() => handleValidate(op.id)}>
                                                        <CheckCircleIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                            {op.status === 'ready' && can('operations.complete') && (
                                                <Tooltip title="Complete">
                                                    <IconButton size="small" color="success" onClick={() => handleComplete(op.id)}>
                                                        <CheckCircleIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                            {op.status !== 'done' && op.status !== 'cancelled' && can('operations.cancel') && (
                                                <Tooltip title="Cancel">
                                                    <IconButton size="small" color="error" onClick={() => handleCancel(op.id)}>
                                                        <CancelIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                            {op.status === 'done' && (
                                                <Tooltip title="Print">
                                                    <IconButton size="small" onClick={() => handlePrint(op)}>
                                                        <PrintIcon />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <Grid container spacing={2}>
                    {kanbanColumns.map((status) => {
                        const statusOps = filteredOperations.filter(op => op.status === status);
                        return (
                            <Grid item xs={12} sm={6} md={2.4} key={status}>
                                <Paper sx={{ p: 1, minHeight: 400 }}>
                                    <Typography variant="h6" gutterBottom>
                                        {STATUS_FLOW[status]?.label || status} ({statusOps.length})
                                    </Typography>
                                    <Box sx={{ maxHeight: 600, overflowY: 'auto' }}>
                                        {statusOps.map((op) => (
                                            <Card key={op.id} sx={{ mb: 1, cursor: 'pointer' }} onClick={() => handleOpenDialog(op)}>
                                                <CardContent>
                                                    <Typography variant="subtitle2" gutterBottom>
                                                        {op.reference}
                                                    </Typography>
                                                    <Chip
                                                        label={OPERATION_TYPES[op.operation_type]?.label}
                                                        size="small"
                                                        sx={{ mb: 1, bgcolor: OPERATION_TYPES[op.operation_type]?.color, color: 'white' }}
                                                    />
                                                    <Typography variant="body2" color="text.secondary">
                                                        {op.from_location_name || '-'} → {op.to_location_name || '-'}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {op.item_count || 0} items
                                                    </Typography>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </Box>
                                </Paper>
                            </Grid>
                        );
                    })}
                </Grid>
            )}

            {/* Operation Form Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                <DialogTitle>
                    {editingOp ? 'Edit Operation' : 'New Operation'}
                    {editingOp && (
                        <Box mt={1}>
                            <Stepper activeStep={editingOp.status === 'draft' ? 0 : editingOp.status === 'ready' ? 1 : 2}>
                                <Step><StepLabel>Draft</StepLabel></Step>
                                <Step><StepLabel>Ready</StepLabel></Step>
                                <Step><StepLabel>Done</StepLabel></Step>
                            </Stepper>
                        </Box>
                    )}
                </DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Operation Type</InputLabel>
                                <Select
                                    value={formData.operation_type}
                                    label="Operation Type"
                                    onChange={(e) => setFormData(prev => ({ ...prev, operation_type: e.target.value }))}
                                    disabled={!!editingOp}
                                >
                                    <MenuItem value="receipt">Receipt (Incoming)</MenuItem>
                                    <MenuItem value="delivery">Delivery (Outgoing)</MenuItem>
                                    <MenuItem value="transfer">Internal Transfer</MenuItem>
                                    <MenuItem value="adjustment">Stock Adjustment</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Scheduled Date"
                                type="date"
                                value={formData.scheduled_date}
                                onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value }))}
                                InputLabelProps={{ shrink: true }}
                            />
                        </Grid>
                        {formData.operation_type !== 'adjustment' && (
                            <>
                                {formData.operation_type !== 'receipt' && (
                                    <Grid item xs={12} sm={6}>
                                        <FormControl fullWidth>
                                            <InputLabel>From Location</InputLabel>
                                            <Select
                                                value={formData.from_location_id}
                                                label="From Location"
                                                onChange={(e) => setFormData(prev => ({ ...prev, from_location_id: e.target.value }))}
                                            >
                                                <MenuItem value="">Select...</MenuItem>
                                                {locations.map((loc) => (
                                                    <MenuItem key={loc.id} value={loc.id}>
                                                        {loc.warehouse_name} - {loc.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                )}
                                {formData.operation_type !== 'delivery' && (
                                    <Grid item xs={12} sm={6}>
                                        <FormControl fullWidth>
                                            <InputLabel>To Location</InputLabel>
                                            <Select
                                                value={formData.to_location_id}
                                                label="To Location"
                                                onChange={(e) => setFormData(prev => ({ ...prev, to_location_id: e.target.value }))}
                                            >
                                                <MenuItem value="">Select...</MenuItem>
                                                {locations.map((loc) => (
                                                    <MenuItem key={loc.id} value={loc.id}>
                                                        {loc.warehouse_name} - {loc.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                )}
                                {formData.operation_type === 'receipt' && (
                                    <Grid item xs={12} sm={6}>
                                        <FormControl fullWidth>
                                            <InputLabel>Receive From (Contact)</InputLabel>
                                            <Select
                                                value={formData.contact_id}
                                                label="Receive From (Contact)"
                                                onChange={(e) => setFormData(prev => ({ ...prev, contact_id: e.target.value }))}
                                            >
                                                <MenuItem value="">Select...</MenuItem>
                                                {contacts.filter(c => ['supplier', 'vendor'].includes(c.contact_type)).map((contact) => (
                                                    <MenuItem key={contact.id} value={contact.id}>
                                                        {contact.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                )}
                                {formData.operation_type === 'delivery' && (
                                    <Grid item xs={12} sm={6}>
                                        <FormControl fullWidth>
                                            <InputLabel>Delivery To (Contact)</InputLabel>
                                            <Select
                                                value={formData.contact_id}
                                                label="Delivery To (Contact)"
                                                onChange={(e) => setFormData(prev => ({ ...prev, contact_id: e.target.value }))}
                                            >
                                                <MenuItem value="">Select...</MenuItem>
                                                {contacts.filter(c => ['customer', 'vendor'].includes(c.contact_type)).map((contact) => (
                                                    <MenuItem key={contact.id} value={contact.id}>
                                                        {contact.name}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                )}
                            </>
                        )}
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Notes"
                                multiline
                                rows={2}
                                value={formData.notes}
                                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant="h6" gutterBottom>Products</Typography>
                            <Box display="flex" gap={1} mb={2}>
                                <FormControl sx={{ flex: 2 }}>
                                    <InputLabel>Product</InputLabel>
                                    <Select
                                        value={newItem.product_id}
                                        label="Product"
                                        onChange={(e) => setNewItem(prev => ({ ...prev, product_id: e.target.value }))}
                                    >
                                        <MenuItem value="">Select...</MenuItem>
                                        {products.map((product) => (
                                            <MenuItem key={product.id} value={product.id}>
                                                [{product.sku}] {product.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <TextField
                                    label="Quantity"
                                    type="number"
                                    value={newItem.quantity}
                                    onChange={(e) => setNewItem(prev => ({ ...prev, quantity: e.target.value }))}
                                    sx={{ flex: 1 }}
                                />
                                <TextField
                                    label="Unit Cost"
                                    type="number"
                                    value={newItem.unit_cost}
                                    onChange={(e) => setNewItem(prev => ({ ...prev, unit_cost: e.target.value }))}
                                    sx={{ flex: 1 }}
                                />
                                <Button variant="outlined" onClick={handleAddItem}>Add</Button>
                            </Box>
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Product</TableCell>
                                            <TableCell align="right">Quantity</TableCell>
                                            <TableCell align="right">Unit Cost</TableCell>
                                            <TableCell align="right">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {formData.items.map((item, index) => (
                                            <TableRow key={index}>
                                                <TableCell>{item.product_sku ? `[${item.product_sku}] ${item.product_name}` : item.product_id}</TableCell>
                                                <TableCell align="right">{item.quantity}</TableCell>
                                                <TableCell align="right">{item.unit_cost || '-'}</TableCell>
                                                <TableCell align="right">
                                                    <IconButton size="small" onClick={() => handleRemoveItem(index)}>
                                                        <DeleteIcon />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    {editingOp && editingOp.status === 'draft' && can('operations.validate') && (
                        <Button onClick={() => handleValidate(editingOp.id)} color="primary">
                            Validate
                        </Button>
                    )}
                    {editingOp && editingOp.status === 'ready' && can('operations.complete') && (
                        <Button onClick={() => handleComplete(editingOp.id)} color="success">
                            Complete
                        </Button>
                    )}
                    <Button onClick={handleSaveOperation} variant="contained">
                        {editingOp ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Print Dialog */}
            {printOperationId && (
                <Dialog open={!!printOperationId} onClose={() => setPrintOperationId(null)} maxWidth="md" fullWidth>
                    <PrintOperation
                        operationId={printOperationId}
                        onClose={() => setPrintOperationId(null)}
                    />
                </Dialog>
            )}
        </Box>
    );
}
