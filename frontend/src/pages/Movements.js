import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    CircularProgress,
    Alert,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Button,
    Chip,
    Grid,
    Card,
    CardContent,
    Tabs,
    Tab
} from '@mui/material';
import {
    Search as SearchIcon,
    ViewList as ViewListIcon,
    ViewModule as ViewModuleIcon,
    Clear as ClearIcon
} from '@mui/icons-material';
import api from '../services/api';

export default function Movements() {
    const [movements, setMovements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [viewMode, setViewMode] = useState('list');
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({
        movement_type: '',
        warehouse_id: '',
        product_id: '',
        start_date: '',
        end_date: ''
    });
    const [warehouses, setWarehouses] = useState([]);
    const [products, setProducts] = useState([]);

    useEffect(() => {
        fetchMovements();
        fetchInitialData();
    }, [filters]);

    const fetchInitialData = async () => {
        try {
            const [warehousesRes, productsRes] = await Promise.all([
                api.get('/warehouses'),
                api.get('/products?is_active=true')
            ]);
            setWarehouses(warehousesRes.data.data || []);
            setProducts(productsRes.data.data || []);
        } catch (err) {
            console.error('Failed to load initial data:', err);
        }
    };

    const fetchMovements = async () => {
        try {
            setLoading(true);
            setError('');
            const params = new URLSearchParams();
            Object.keys(filters).forEach(key => {
                if (filters[key]) params.append(key, filters[key]);
            });
            if (searchTerm) params.append('search', searchTerm);
            
            const response = await api.get(`/movements?${params.toString()}`);
            setMovements(response.data.data || []);
        } catch (err) {
            console.error('Movements fetch error:', err);
            setError(err.response?.data?.message || 'Failed to load movements');
            setMovements([]);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => ({ ...prev, [field]: value }));
    };

    const clearFilters = () => {
        setFilters({
            movement_type: '',
            warehouse_id: '',
            product_id: '',
            start_date: '',
            end_date: ''
        });
        setSearchTerm('');
    };

    const getMovementColor = (type) => {
        switch (type) {
            case 'in':
                return '#2e7d32'; // Green
            case 'out':
                return '#d32f2f'; // Red
            case 'transfer':
                return '#9c27b0'; // Purple
            case 'adjustment':
                return '#ed6c02'; // Orange
            default:
                return '#757575';
        }
    };

    const groupedByReference = movements.reduce((acc, movement) => {
        const ref = movement.reference || 'N/A';
        if (!acc[ref]) {
            acc[ref] = [];
        }
        acc[ref].push(movement);
        return acc;
    }, {});

    const hasActiveFilters = Object.values(filters).some(v => v !== '') || searchTerm;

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
                <Typography variant="h4">Move History</Typography>
                <Box display="flex" gap={1}>
                    <TextField
                        size="small"
                        placeholder="Search by reference, product..."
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
                    {hasActiveFilters && (
                        <Button
                            startIcon={<ClearIcon />}
                            onClick={clearFilters}
                            size="small"
                        >
                            Clear
                        </Button>
                    )}
                </Box>
            </Box>

            {/* Filters */}
            <Paper sx={{ p: 2, mb: 2 }}>
                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Movement Type</InputLabel>
                            <Select
                                value={filters.movement_type}
                                label="Movement Type"
                                onChange={(e) => handleFilterChange('movement_type', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="in">In</MenuItem>
                                <MenuItem value="out">Out</MenuItem>
                                <MenuItem value="transfer">Transfer</MenuItem>
                                <MenuItem value="adjustment">Adjustment</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Warehouse</InputLabel>
                            <Select
                                value={filters.warehouse_id}
                                label="Warehouse"
                                onChange={(e) => handleFilterChange('warehouse_id', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                {warehouses.map((wh) => (
                                    <MenuItem key={wh.id} value={wh.id}>
                                        {wh.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Product</InputLabel>
                            <Select
                                value={filters.product_id}
                                label="Product"
                                onChange={(e) => handleFilterChange('product_id', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                {products.map((p) => (
                                    <MenuItem key={p.id} value={p.id}>
                                        {p.sku} - {p.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <TextField
                            fullWidth
                            size="small"
                            label="Start Date"
                            type="date"
                            value={filters.start_date}
                            onChange={(e) => handleFilterChange('start_date', e.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <TextField
                            fullWidth
                            size="small"
                            label="End Date"
                            type="date"
                            value={filters.end_date}
                            onChange={(e) => handleFilterChange('end_date', e.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Grid>
                </Grid>
            </Paper>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

            {movements.length === 0 && !loading ? (
                <Paper sx={{ p: 3, textAlign: 'center' }}>
                    <Typography variant="h6" color="textSecondary" gutterBottom>
                        No movements found
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                        {hasActiveFilters ? 'Try adjusting your filters or search terms.' : 'Stock movements will appear here once operations are completed.'}
                    </Typography>
                </Paper>
            ) : viewMode === 'list' ? (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Reference</TableCell>
                                <TableCell>Date</TableCell>
                                <TableCell>Product</TableCell>
                                <TableCell>From</TableCell>
                                <TableCell>To</TableCell>
                                <TableCell align="right">Quantity</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>Status</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {Object.entries(groupedByReference).map(([reference, refMovements]) => (
                                <React.Fragment key={reference}>
                                    {refMovements.map((movement, idx) => (
                                        <TableRow
                                            key={movement.id}
                                            sx={{
                                                bgcolor: movement.movement_type === 'in' ? '#e8f5e9' :
                                                         movement.movement_type === 'out' ? '#ffebee' : 'transparent'
                                            }}
                                        >
                                            {idx === 0 && (
                                                <TableCell rowSpan={refMovements.length}>
                                                    {movement.reference}
                                                </TableCell>
                                            )}
                                            <TableCell>
                                                {new Date(movement.movement_date).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>
                                                [{movement.sku}] {movement.product_name}
                                            </TableCell>
                                            <TableCell>{movement.from_location_name || '-'}</TableCell>
                                            <TableCell>{movement.to_location_name || '-'}</TableCell>
                                            <TableCell align="right">
                                                {parseFloat(movement.quantity).toFixed(3)}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={movement.movement_type.toUpperCase()}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: getMovementColor(movement.movement_type),
                                                        color: 'white'
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                {movement.operation_type && (
                                                    <Chip
                                                        label={movement.operation_type}
                                                        size="small"
                                                        variant="outlined"
                                                    />
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </React.Fragment>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <Grid container spacing={2}>
                    {['in', 'out', 'transfer', 'adjustment'].map((type) => {
                        const typeMovements = movements.filter(m => m.movement_type === type);
                        return (
                            <Grid item xs={12} sm={6} md={3} key={type}>
                                <Paper sx={{ p: 1, minHeight: 400, bgcolor: `${getMovementColor(type)}10` }}>
                                    <Typography variant="h6" gutterBottom>
                                        {type.toUpperCase()} ({typeMovements.length})
                                    </Typography>
                                    <Box sx={{ maxHeight: 600, overflowY: 'auto' }}>
                                        {Object.entries(
                                            typeMovements.reduce((acc, m) => {
                                                const ref = m.reference || 'N/A';
                                                if (!acc[ref]) acc[ref] = [];
                                                acc[ref].push(m);
                                                return acc;
                                            }, {})
                                        ).map(([reference, refMovements]) => (
                                            <Card key={reference} sx={{ mb: 1 }}>
                                                <CardContent>
                                                    <Typography variant="subtitle2" gutterBottom>
                                                        {reference}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {new Date(refMovements[0].movement_date).toLocaleDateString()}
                                                    </Typography>
                                                    {refMovements.map((m) => (
                                                        <Typography key={m.id} variant="body2" sx={{ mt: 0.5 }}>
                                                            [{m.sku}] {m.product_name} - {parseFloat(m.quantity).toFixed(3)}
                                                        </Typography>
                                                    ))}
                                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                                        {refMovements[0].from_location_name || '-'} → {refMovements[0].to_location_name || '-'}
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
        </Box>
    );
}
