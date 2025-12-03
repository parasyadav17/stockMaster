const express = require('express');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get dashboard KPIs
router.get('/kpis', authenticate, async (req, res) => {
    try {
        const { warehouse_id, location_id, category_id, status, operation_type } = req.query;

        // Build WHERE clause
        let whereClause = 'WHERE 1=1';
        const params = [];

        if (warehouse_id) {
            whereClause += ' AND w.id = ?';
            params.push(warehouse_id);
        }

        if (location_id) {
            whereClause += ' AND l.id = ?';
            params.push(location_id);
        }

        // Total Products in Stock
        let productWhere = '';
        let productParams = [];
        if (location_id) {
            productWhere = 'WHERE si.location_id = ?';
            productParams = [location_id];
        } else if (warehouse_id) {
            productWhere = 'WHERE l.warehouse_id = ?';
            productParams = [warehouse_id];
        }
        
        let totalProductsQuery = `SELECT 
              COALESCE(COUNT(DISTINCT si.product_id), 0) as total_products,
              COALESCE(SUM(si.quantity_on_hand), 0) as total_quantity
       FROM stock_inventory si
       JOIN locations l ON si.location_id = l.id
       JOIN warehouses w ON l.warehouse_id = w.id
       ${productWhere}`;
       
        let totalProducts = [{ total_products: 0, total_quantity: 0 }];
        try {
            const [result] = await db.query(totalProductsQuery, productParams);
            totalProducts = result;
        } catch (err) {
            console.error('Total products query error:', err);
            // Use default values if query fails
        }

        // Low Stock / Out of Stock Items
        let lowStockWhere = 'WHERE si.quantity_available <= COALESCE(p.reorder_level, 0)';
        let lowStockParams = [];
        if (location_id) {
            lowStockWhere += ' AND l.id = ?';
            lowStockParams = [location_id];
        } else if (warehouse_id) {
            lowStockWhere += ' AND w.id = ?';
            lowStockParams = [warehouse_id];
        }
        
        let lowStock = [{ low_stock_count: 0 }];
        try {
            const [result] = await db.query(
                `SELECT COALESCE(COUNT(DISTINCT si.product_id), 0) as low_stock_count
         FROM stock_inventory si
         JOIN products p ON si.product_id = p.id
         JOIN locations l ON si.location_id = l.id
         JOIN warehouses w ON l.warehouse_id = w.id
         ${lowStockWhere}`,
                lowStockParams
            );
            lowStock = result;
        } catch (err) {
            console.error('Low stock query error:', err);
            // Use default values if query fails
        }

        // Pending Receipts
        let receiptWhere = "WHERE o.operation_type = 'receipt' AND o.status IN ('draft', 'waiting', 'ready')";
        let receiptParams = [];
        if (warehouse_id) {
            receiptWhere += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            receiptParams = [warehouse_id, warehouse_id];
        }
        
        let pendingReceipts = [{ pending_count: 0 }];
        try {
            const [result] = await db.query(
                `SELECT COALESCE(COUNT(*), 0) as pending_count
         FROM operations o
         LEFT JOIN locations l_from ON o.from_location_id = l_from.id
         LEFT JOIN locations l_to ON o.to_location_id = l_to.id
         ${receiptWhere}`,
                receiptParams
            );
            pendingReceipts = result;
        } catch (err) {
            console.error('Pending receipts query error:', err);
            // Use default values if query fails
        }

        // Pending Deliveries
        let deliveryWhere = "WHERE o.operation_type = 'delivery' AND o.status IN ('draft', 'waiting', 'ready')";
        let deliveryParams = [];
        if (warehouse_id) {
            deliveryWhere += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            deliveryParams = [warehouse_id, warehouse_id];
        }
        
        let pendingDeliveries = [{ pending_count: 0 }];
        try {
            const [result] = await db.query(
                `SELECT COALESCE(COUNT(*), 0) as pending_count
         FROM operations o
         LEFT JOIN locations l_from ON o.from_location_id = l_from.id
         LEFT JOIN locations l_to ON o.to_location_id = l_to.id
         ${deliveryWhere}`,
                deliveryParams
            );
            pendingDeliveries = result;
        } catch (err) {
            console.error('Pending deliveries query error:', err);
            // Use default values if query fails
        }

        // Internal Transfers Scheduled
        let transferWhere = "WHERE o.operation_type = 'transfer' AND o.status IN ('draft', 'waiting', 'ready')";
        let transferParams = [];
        if (warehouse_id) {
            transferWhere += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            transferParams = [warehouse_id, warehouse_id];
        }
        
        let pendingTransfers = [{ pending_count: 0 }];
        try {
            const [result] = await db.query(
                `SELECT COALESCE(COUNT(*), 0) as pending_count
         FROM operations o
         LEFT JOIN locations l_from ON o.from_location_id = l_from.id
         LEFT JOIN locations l_to ON o.to_location_id = l_to.id
         ${transferWhere}`,
                transferParams
            );
            pendingTransfers = result;
        } catch (err) {
            console.error('Pending transfers query error:', err);
            // Use default values if query fails
        }

        res.json({
            success: true,
            data: {
                total_products: totalProducts && totalProducts[0] ? (totalProducts[0].total_products || 0) : 0,
                total_quantity: totalProducts && totalProducts[0] ? (parseFloat(totalProducts[0].total_quantity) || 0) : 0,
                low_stock_items: lowStock && lowStock[0] ? (lowStock[0].low_stock_count || 0) : 0,
                pending_receipts: pendingReceipts && pendingReceipts[0] ? (pendingReceipts[0].pending_count || 0) : 0,
                pending_deliveries: pendingDeliveries && pendingDeliveries[0] ? (pendingDeliveries[0].pending_count || 0) : 0,
                pending_transfers: pendingTransfers && pendingTransfers[0] ? (pendingTransfers[0].pending_count || 0) : 0
            }
        });
    } catch (error) {
        console.error('Dashboard KPIs error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch dashboard KPIs',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Get recent operations
router.get('/recent-operations', authenticate, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const { status, operation_type, warehouse_id } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (status) {
            whereClause += ' AND o.status = ?';
            params.push(status);
        }

        if (operation_type) {
            whereClause += ' AND o.operation_type = ?';
            params.push(operation_type);
        }

        if (warehouse_id) {
            whereClause += ' AND (l_from.warehouse_id = ? OR l_to.warehouse_id = ?)';
            params.push(warehouse_id, warehouse_id);
        }

        // Build query with LIMIT as number (not parameterized - MySQL doesn't support LIMIT with ?)
        const limitValue = parseInt(limit) || 10;
        const query = `SELECT o.id, o.reference, o.operation_type, o.status, o.scheduled_date,
              o.created_at, u.full_name as responsible_name,
              l_from.name as from_location, l_to.name as to_location,
              c.name as contact_name
       FROM operations o
       LEFT JOIN users u ON o.responsible_user_id = u.id
       LEFT JOIN locations l_from ON o.from_location_id = l_from.id
       LEFT JOIN locations l_to ON o.to_location_id = l_to.id
       LEFT JOIN contacts c ON o.contact_id = c.id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT ${limitValue}`;
       
        const [operations] = await db.query(query, params);

        res.json({ success: true, data: operations || [] });
    } catch (error) {
        console.error('Recent operations error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch recent operations',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;

