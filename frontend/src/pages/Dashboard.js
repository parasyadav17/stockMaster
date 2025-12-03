import React, { useEffect, useState } from 'react';
import {
    Grid,
    Paper,
    Typography,
    Box,
    Card,
    CardContent,
    CircularProgress,
    Alert,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Chip,
    Button
} from '@mui/material';
import {
    Inventory as InventoryIcon,
    Warning as WarningIcon,
    Receipt as ReceiptIcon,
    LocalShipping as DeliveryIcon,
    SwapHoriz as TransferIcon,
    FilterList as FilterIcon,
    Clear as ClearIcon
} from '@mui/icons-material';
import api from '../services/api';

export default function Dashboard() {
    const [kpis, setKpis] = useState(null);
    const [recentOps, setRecentOps] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState({
        operation_type: '',
        status: '',
        warehouse_id: '',
        location_id: '',
        category_id: ''
    });
    const [warehouses, setWarehouses] = useState([]);
    const [locations, setLocations] = useState([]);
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        fetchData();
    }, [filters]);

    const fetchInitialData = async () => {
        try {
            const [warehousesRes, categoriesRes] = await Promise.all([
                api.get('/warehouses'),
                api.get('/products/categories/list')
            ]);
            setWarehouses(warehousesRes.data.data || []);
            setCategories(categoriesRes.data.data || []);
        } catch (err) {
            console.error('Failed to load initial data:', err);
        }
    };

    useEffect(() => {
        if (filters.warehouse_id) {
            api.get(`/locations?warehouse_id=${filters.warehouse_id}`)
                .then(res => setLocations(res.data.data || []))
                .catch(err => console.error('Failed to load locations:', err));
        } else {
            setLocations([]);
        }
    }, [filters.warehouse_id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            Object.keys(filters).forEach(key => {
                if (filters[key]) params.append(key, filters[key]);
            });
            
            const [kpisRes, opsRes] = await Promise.all([
                api.get(`/dashboard/kpis?${params.toString()}`),
                api.get(`/dashboard/recent-operations?limit=10&${params.toString()}`)
            ]);
            setKpis(kpisRes.data.data);
            setRecentOps(opsRes.data.data);
        } catch (err) {
            console.error('Dashboard error:', err);
            setError(err.response?.data?.message || 'Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => {
            const newFilters = { ...prev, [field]: value };
            if (field === 'warehouse_id') {
                newFilters.location_id = ''; // Reset location when warehouse changes
            }
            return newFilters;
        });
    };

    const clearFilters = () => {
        setFilters({
            operation_type: '',
            status: '',
            warehouse_id: '',
            location_id: '',
            category_id: ''
        });
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return <Alert severity="error">{error}</Alert>;
    }

    const kpiCards = [
        {
            title: 'Total Products',
            value: kpis?.total_products || 0,
            icon: <InventoryIcon />,
            color: '#1976d2'
        },
        {
            title: 'Low Stock Items',
            value: kpis?.low_stock_items || 0,
            icon: <WarningIcon />,
            color: '#ed6c02'
        },
        {
            title: 'Pending Receipts',
            value: kpis?.pending_receipts || 0,
            icon: <ReceiptIcon />,
            color: '#2e7d32'
        },
        {
            title: 'Pending Deliveries',
            value: kpis?.pending_deliveries || 0,
            icon: <DeliveryIcon />,
            color: '#d32f2f'
        },
        {
            title: 'Pending Transfers',
            value: kpis?.pending_transfers || 0,
            icon: <TransferIcon />,
            color: '#9c27b0'
        }
    ];

    const hasActiveFilters = Object.values(filters).some(v => v !== '');

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h4">Dashboard</Typography>
                {hasActiveFilters && (
                    <Button
                        startIcon={<ClearIcon />}
                        onClick={clearFilters}
                        size="small"
                    >
                        Clear Filters
                    </Button>
                )}
            </Box>

            {/* Filters */}
            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <FilterIcon />
                    <Typography variant="h6">Filters</Typography>
                </Box>
                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Operation Type</InputLabel>
                            <Select
                                value={filters.operation_type}
                                label="Operation Type"
                                onChange={(e) => handleFilterChange('operation_type', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="receipt">Receipt</MenuItem>
                                <MenuItem value="delivery">Delivery</MenuItem>
                                <MenuItem value="transfer">Transfer</MenuItem>
                                <MenuItem value="adjustment">Adjustment</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={filters.status}
                                label="Status"
                                onChange={(e) => handleFilterChange('status', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="draft">Draft</MenuItem>
                                <MenuItem value="waiting">Waiting</MenuItem>
                                <MenuItem value="ready">Ready</MenuItem>
                                <MenuItem value="done">Done</MenuItem>
                                <MenuItem value="cancelled">Cancelled</MenuItem>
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
                        <FormControl fullWidth size="small" disabled={!filters.warehouse_id}>
                            <InputLabel>Location</InputLabel>
                            <Select
                                value={filters.location_id}
                                label="Location"
                                onChange={(e) => handleFilterChange('location_id', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                {locations.map((loc) => (
                                    <MenuItem key={loc.id} value={loc.id}>
                                        {loc.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Category</InputLabel>
                            <Select
                                value={filters.category_id}
                                label="Category"
                                onChange={(e) => handleFilterChange('category_id', e.target.value)}
                            >
                                <MenuItem value="">All</MenuItem>
                                {categories.map((cat) => (
                                    <MenuItem key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                </Grid>
            </Paper>

            <Grid container spacing={3}>
                {kpiCards.map((card, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                        <Card>
                            <CardContent>
                                <Box display="flex" alignItems="center" justifyContent="space-between">
                                    <Box>
                                        <Typography color="textSecondary" gutterBottom>
                                            {card.title}
                                        </Typography>
                                        <Typography variant="h4">{card.value}</Typography>
                                    </Box>
                                    <Box sx={{ color: card.color, fontSize: 48 }}>
                                        {card.icon}
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
                <Grid item xs={12}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>
                            Recent Operations
                        </Typography>
                        {recentOps.length === 0 ? (
                            <Typography color="textSecondary">No recent operations</Typography>
                        ) : (
                            <Box component="table" sx={{ width: '100%', mt: 2 }}>
                                <thead>
                                    <tr>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>Reference</th>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>Type</th>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>From</th>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>To</th>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>Status</th>
                                        <th style={{ textAlign: 'left', padding: '8px' }}>Scheduled Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentOps.map((op) => {
                                        const isLate = op.scheduled_date && new Date(op.scheduled_date) < new Date() && op.status !== 'done';
                                        return (
                                            <tr key={op.id} style={{ backgroundColor: isLate ? '#ffebee' : 'transparent' }}>
                                                <td style={{ padding: '8px' }}>
                                                    {op.reference}
                                                    {isLate && <Chip label="Late" color="error" size="small" sx={{ ml: 1 }} />}
                                                </td>
                                                <td style={{ padding: '8px' }}>{op.operation_type}</td>
                                                <td style={{ padding: '8px' }}>{op.from_location || '-'}</td>
                                                <td style={{ padding: '8px' }}>{op.to_location || '-'}</td>
                                                <td style={{ padding: '8px' }}>
                                                    <Chip
                                                        label={op.status}
                                                        color={
                                                            op.status === 'done' ? 'success' :
                                                            op.status === 'ready' ? 'info' :
                                                            op.status === 'waiting' ? 'warning' :
                                                            op.status === 'cancelled' ? 'error' : 'default'
                                                        }
                                                        size="small"
                                                    />
                                                </td>
                                                <td style={{ padding: '8px' }}>
                                                    {op.scheduled_date ? new Date(op.scheduled_date).toLocaleDateString() : '-'}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </Box>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}

