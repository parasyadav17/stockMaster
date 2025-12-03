import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Button,
    CircularProgress
} from '@mui/material';
import { Print as PrintIcon, Close as CloseIcon } from '@mui/icons-material';
import api from '../services/api';

export default function PrintOperation({ operationId, onClose }) {
    const [operation, setOperation] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (operationId) {
            fetchOperation();
        }
    }, [operationId]);

    const fetchOperation = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/operations/${operationId}`);
            setOperation(response.data.data);
        } catch (err) {
            console.error('Failed to load operation:', err);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" p={3}>
                <CircularProgress />
            </Box>
        );
    }

    if (!operation) {
        return <Typography>Operation not found</Typography>;
    }

    const isReceipt = operation.operation_type === 'receipt';
    const isDelivery = operation.operation_type === 'delivery';

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} sx={{ '@media print': { display: 'none' } }}>
                <Typography variant="h6">
                    {isReceipt ? 'Receipt' : isDelivery ? 'Delivery Order' : 'Operation'} - {operation.reference}
                </Typography>
                <Box>
                    <Button startIcon={<PrintIcon />} onClick={handlePrint} variant="contained" sx={{ mr: 1 }}>
                        Print
                    </Button>
                    <Button startIcon={<CloseIcon />} onClick={onClose}>
                        Close
                    </Button>
                </Box>
            </Box>
            <Paper sx={{ p: 3, '@media print': { boxShadow: 'none', p: 2 } }}>
                <Box mb={3}>
                    <Typography variant="h4" gutterBottom>
                        StockMaster
                    </Typography>
                    <Typography variant="h5" gutterBottom>
                        {isReceipt ? 'RECEIPT' : isDelivery ? 'DELIVERY ORDER' : operation.operation_type.toUpperCase()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Reference: {operation.reference}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Date: {new Date(operation.created_at).toLocaleDateString()}
                    </Typography>
                    {operation.scheduled_date && (
                        <Typography variant="body2" color="text.secondary">
                            Scheduled Date: {new Date(operation.scheduled_date).toLocaleDateString()}
                        </Typography>
                    )}
                    {operation.completed_date && (
                        <Typography variant="body2" color="text.secondary">
                            Completed Date: {new Date(operation.completed_date).toLocaleDateString()}
                        </Typography>
                    )}
                </Box>

                <Box mb={3}>
                    <Typography variant="subtitle1" gutterBottom>
                        {isReceipt ? 'Receive From' : isDelivery ? 'Delivery To' : 'Contact'}
                    </Typography>
                    <Typography variant="body1">{operation.contact_name || '-'}</Typography>
                    {operation.contact_id && (
                        <Typography variant="body2" color="text.secondary">
                            Contact ID: {operation.contact_id}
                        </Typography>
                    )}
                </Box>

                <Box mb={3}>
                    <Typography variant="subtitle1" gutterBottom>Locations</Typography>
                    {operation.from_location_name && (
                        <Typography variant="body1">
                            From: {operation.from_location_name}
                        </Typography>
                    )}
                    {operation.to_location_name && (
                        <Typography variant="body1">
                            To: {operation.to_location_name}
                        </Typography>
                    )}
                </Box>

                <Box mb={3}>
                    <Typography variant="subtitle1" gutterBottom>Responsible</Typography>
                    <Typography variant="body1">{operation.responsible_name || '-'}</Typography>
                </Box>

                <Box mb={3}>
                    <Typography variant="subtitle1" gutterBottom>Status</Typography>
                    <Typography variant="body1" sx={{ textTransform: 'capitalize' }}>
                        {operation.status}
                    </Typography>
                </Box>

                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Product</TableCell>
                            <TableCell>SKU</TableCell>
                            <TableCell align="right">Quantity</TableCell>
                            <TableCell align="right">Unit Cost</TableCell>
                            <TableCell align="right">Total</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {operation.items && operation.items.map((item, index) => (
                            <TableRow key={index}>
                                <TableCell>{item.product_name}</TableCell>
                                <TableCell>{item.sku}</TableCell>
                                <TableCell align="right">
                                    {parseFloat(item.quantity).toFixed(3)} {item.unit_of_measure}
                                </TableCell>
                                <TableCell align="right">
                                    {item.unit_cost ? `$${parseFloat(item.unit_cost).toFixed(2)}` : '-'}
                                </TableCell>
                                <TableCell align="right">
                                    {item.unit_cost ? `$${(parseFloat(item.quantity) * parseFloat(item.unit_cost)).toFixed(2)}` : '-'}
                                </TableCell>
                            </TableRow>
                        ))}
                        {operation.items && operation.items.length > 0 && (
                            <TableRow>
                                <TableCell colSpan={4} align="right">
                                    <Typography variant="subtitle1">Total:</Typography>
                                </TableCell>
                                <TableCell align="right">
                                    <Typography variant="subtitle1">
                                        ${operation.items.reduce((sum, item) => {
                                            if (item.unit_cost) {
                                                return sum + (parseFloat(item.quantity) * parseFloat(item.unit_cost));
                                            }
                                            return sum;
                                        }, 0).toFixed(2)}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>

                {operation.notes && (
                    <Box mt={3}>
                        <Typography variant="subtitle1" gutterBottom>Notes</Typography>
                        <Typography variant="body2">{operation.notes}</Typography>
                    </Box>
                )}

                <Box mt={4} sx={{ '@media print': { pageBreakInside: 'avoid' } }}>
                    <Typography variant="body2" color="text.secondary" align="center">
                        Generated by StockMaster Inventory Management System
                    </Typography>
                    <Typography variant="body2" color="text.secondary" align="center">
                        {new Date().toLocaleString()}
                    </Typography>
                </Box>
            </Paper>
        </Box>
    );
}

