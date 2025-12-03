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
    Grid,
    Card,
    CardContent,
    ExpansionPanel,
    ExpansionPanelSummary,
    ExpansionPanelDetails
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    ExpandMore as ExpandMoreIcon,
    Warning as WarningIcon
} from '@mui/icons-material';
import api from '../services/api';
import { usePermissions } from '../hooks/usePermissions';

export default function Products() {
    const { can } = usePermissions();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        sku: '',
        barcode: '',
        category_id: '',
        unit_of_measure: 'pcs',
        description: '',
        per_unit_cost: '',
        selling_price: '',
        reorder_level: '',
        reorder_quantity: '',
        min_stock_level: '',
        max_stock_level: ''
    });
    const [categories, setCategories] = useState([]);
    const [expandedProduct, setExpandedProduct] = useState(null);

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await api.get('/products');
            setProducts(response.data.data);
        } catch (err) {
            setError('Failed to load products');
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await api.get('/products/categories/list');
            setCategories(response.data.data || []);
        } catch (err) {
            console.error('Failed to load categories:', err);
        }
    };

    const handleOpenDialog = (product = null) => {
        if (product) {
            setEditingProduct(product);
            setFormData({
                name: product.name || '',
                sku: product.sku || '',
                barcode: product.barcode || '',
                category_id: product.category_id || '',
                unit_of_measure: product.unit_of_measure || 'pcs',
                description: product.description || '',
                per_unit_cost: product.per_unit_cost || '',
                selling_price: product.selling_price || '',
                reorder_level: product.reorder_level || '',
                reorder_quantity: product.reorder_quantity || '',
                min_stock_level: product.min_stock_level || '',
                max_stock_level: product.max_stock_level || ''
            });
        } else {
            setEditingProduct(null);
            setFormData({
                name: '',
                sku: '',
                barcode: '',
                category_id: '',
                unit_of_measure: 'pcs',
                description: '',
                per_unit_cost: '',
                selling_price: '',
                reorder_level: '',
                reorder_quantity: '',
                min_stock_level: '',
                max_stock_level: ''
            });
        }
        setDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setDialogOpen(false);
        setEditingProduct(null);
    };

    const handleSaveProduct = async () => {
        try {
            if (!formData.name || !formData.sku) {
                setError('Name and SKU are required');
                return;
            }

            const payload = {
                ...formData,
                per_unit_cost: formData.per_unit_cost ? parseFloat(formData.per_unit_cost) : 0,
                selling_price: formData.selling_price ? parseFloat(formData.selling_price) : null,
                reorder_level: formData.reorder_level ? parseFloat(formData.reorder_level) : 0,
                reorder_quantity: formData.reorder_quantity ? parseFloat(formData.reorder_quantity) : 0,
                min_stock_level: formData.min_stock_level ? parseFloat(formData.min_stock_level) : 0,
                max_stock_level: formData.max_stock_level ? parseFloat(formData.max_stock_level) : null,
                category_id: formData.category_id || null
            };

            if (editingProduct) {
                await api.put(`/products/${editingProduct.id}`, payload);
            } else {
                await api.post('/products', payload);
            }
            
            handleCloseDialog();
            fetchProducts();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save product');
        }
    };

    const fetchProductStock = async (productId) => {
        try {
            const response = await api.get(`/products/${productId}`);
            return response.data.data.stock_locations || [];
        } catch (err) {
            console.error('Failed to load product stock:', err);
            return [];
        }
    };

    const isLowStock = (product) => {
        const totalAvailable = parseFloat(product.total_available || 0);
        const reorderLevel = parseFloat(product.reorder_level || 0);
        return totalAvailable <= reorderLevel && totalAvailable > 0;
    };

    const isOutOfStock = (product) => {
        return parseFloat(product.total_available || 0) <= 0;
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
                <Typography variant="h4">Products</Typography>
                {can('products.create') && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
                        Add Product
                    </Button>
                )}
            </Box>
            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>SKU</TableCell>
                            <TableCell>Name</TableCell>
                            <TableCell>Category</TableCell>
                            <TableCell align="right">Per Unit Cost</TableCell>
                            <TableCell align="right">On Hand</TableCell>
                            <TableCell align="right">Free to Use</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {products.map((product) => {
                            const lowStock = isLowStock(product);
                            const outOfStock = isOutOfStock(product);
                            return (
                                <React.Fragment key={product.id}>
                                    <TableRow>
                                        <TableCell>{product.sku}</TableCell>
                                        <TableCell>{product.name}</TableCell>
                                        <TableCell>{product.category_name || '-'}</TableCell>
                                        <TableCell align="right">
                                            {parseFloat(product.per_unit_cost || 0).toFixed(2)}
                                        </TableCell>
                                        <TableCell align="right">
                                            {parseFloat(product.total_on_hand || 0).toFixed(3)} {product.unit_of_measure}
                                        </TableCell>
                                        <TableCell align="right">
                                            {parseFloat(product.total_available || 0).toFixed(3)} {product.unit_of_measure}
                                        </TableCell>
                                        <TableCell>
                                            {outOfStock && (
                                                <Chip label="Out of Stock" color="error" size="small" />
                                            )}
                                            {lowStock && !outOfStock && (
                                                <Chip label="Low Stock" color="warning" size="small" icon={<WarningIcon />} />
                                            )}
                                            {!lowStock && !outOfStock && (
                                                <Chip label="In Stock" color="success" size="small" />
                                            )}
                                        </TableCell>
                                        <TableCell align="right">
                                            {can('products.update') && (
                                                <IconButton size="small" onClick={() => handleOpenDialog(product)}>
                                                    <EditIcon />
                                                </IconButton>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                </React.Fragment>
                            );
                        })}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Product Form Dialog */}
            <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
                <DialogTitle>{editingProduct ? 'Edit Product' : 'New Product'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Product Name"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="SKU / Code"
                                value={formData.sku}
                                onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                                required
                                disabled={!!editingProduct}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Barcode"
                                value={formData.barcode}
                                onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Category</InputLabel>
                                <Select
                                    value={formData.category_id}
                                    label="Category"
                                    onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                                >
                                    <MenuItem value="">None</MenuItem>
                                    {categories.map((cat) => (
                                        <MenuItem key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Unit of Measure</InputLabel>
                                <Select
                                    value={formData.unit_of_measure}
                                    label="Unit of Measure"
                                    onChange={(e) => setFormData(prev => ({ ...prev, unit_of_measure: e.target.value }))}
                                >
                                    <MenuItem value="pcs">Pieces</MenuItem>
                                    <MenuItem value="kg">Kilograms</MenuItem>
                                    <MenuItem value="g">Grams</MenuItem>
                                    <MenuItem value="l">Liters</MenuItem>
                                    <MenuItem value="ml">Milliliters</MenuItem>
                                    <MenuItem value="m">Meters</MenuItem>
                                    <MenuItem value="cm">Centimeters</MenuItem>
                                    <MenuItem value="box">Box</MenuItem>
                                    <MenuItem value="pack">Pack</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Per Unit Cost"
                                type="number"
                                value={formData.per_unit_cost}
                                onChange={(e) => setFormData(prev => ({ ...prev, per_unit_cost: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Selling Price"
                                type="number"
                                value={formData.selling_price}
                                onChange={(e) => setFormData(prev => ({ ...prev, selling_price: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Reorder Level"
                                type="number"
                                value={formData.reorder_level}
                                onChange={(e) => setFormData(prev => ({ ...prev, reorder_level: e.target.value }))}
                                helperText="Alert when stock falls below this level"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Reorder Quantity"
                                type="number"
                                value={formData.reorder_quantity}
                                onChange={(e) => setFormData(prev => ({ ...prev, reorder_quantity: e.target.value }))}
                                helperText="Suggested order quantity"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Min Stock Level"
                                type="number"
                                value={formData.min_stock_level}
                                onChange={(e) => setFormData(prev => ({ ...prev, min_stock_level: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Max Stock Level"
                                type="number"
                                value={formData.max_stock_level}
                                onChange={(e) => setFormData(prev => ({ ...prev, max_stock_level: e.target.value }))}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Description"
                                multiline
                                rows={3}
                                value={formData.description}
                                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSaveProduct} variant="contained">
                        {editingProduct ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
