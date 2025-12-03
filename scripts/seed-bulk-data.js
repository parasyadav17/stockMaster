/**
 * Bulk Seed Data Script for StockMaster
 * This script populates the database with comprehensive test data including:
 * - Warehouses and Locations
 * - Products and Categories
 * - Contacts
 * - Completed Operations (which generate movements)
 * - Stock Inventory
 */

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'stockmaster',
    multipleStatements: true
};

// Helper function to generate dates
const getRandomDate = (daysAgo) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().slice(0, 19).replace('T', ' ');
};

// Helper function to get random item from array
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Helper function to get random number
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function seedBulkData() {
    let connection;
    
    try {
        console.log('Connecting to database...');
        connection = await mysql.createConnection(config);
        console.log('Connected successfully!');

        // Get existing data
        const [users] = await connection.query('SELECT id FROM users LIMIT 1');
        if (users.length === 0) {
            console.error('No users found. Please run init-database.js first.');
            process.exit(1);
        }
        const userId = users[0].id;

        // Get existing warehouses and locations
        const [warehouses] = await connection.query('SELECT id, short_code FROM warehouses WHERE is_active = TRUE');
        const [locations] = await connection.query('SELECT id, warehouse_id FROM locations WHERE is_active = TRUE');
        const [products] = await connection.query('SELECT id FROM products WHERE is_active = TRUE');
        const [contacts] = await connection.query('SELECT id FROM contacts WHERE is_active = TRUE');
        const [categories] = await connection.query('SELECT id FROM product_categories');

        if (warehouses.length === 0 || locations.length === 0 || products.length === 0) {
            console.error('Insufficient base data. Please ensure warehouses, locations, and products exist.');
            process.exit(1);
        }

        console.log(`Found ${warehouses.length} warehouses, ${locations.length} locations, ${products.length} products`);

        // Generate additional warehouses if needed
        if (warehouses.length < 3) {
            console.log('Creating additional warehouses...');
            const warehouseCodes = ['WH1', 'WH2', 'WH3', 'WH4', 'WH5'];
            const warehouseNames = [
                'Main Warehouse', 'Secondary Warehouse', 'Distribution Center',
                'Regional Warehouse', 'Storage Facility'
            ];
            
            for (let i = warehouses.length; i < 3; i++) {
                await connection.query(
                    `INSERT INTO warehouses (name, short_code, address, city, state, country, postal_code, is_active, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
                    [
                        warehouseNames[i] || `Warehouse ${i + 1}`,
                        warehouseCodes[i] || `WH${i + 1}`,
                        `${randomInt(100, 999)} Industrial Ave`,
                        randomItem(['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix']),
                        randomItem(['NY', 'CA', 'IL', 'TX', 'AZ']),
                        'USA',
                        `${randomInt(10000, 99999)}`,
                        userId
                    ]
                );
            }
            
            // Refresh warehouses
            const [newWarehouses] = await connection.query('SELECT id, short_code FROM warehouses WHERE is_active = TRUE');
            warehouses.push(...newWarehouses.slice(warehouses.length));
        }

        // Generate additional locations
        if (locations.length < 10) {
            console.log('Creating additional locations...');
            const locationTypes = ['zone', 'rack', 'shelf', 'room', 'other'];
            const locationNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
            
            for (let i = locations.length; i < 10; i++) {
                const warehouse = randomItem(warehouses);
                const locationName = `${randomItem(locationNames)}-${randomInt(1, 50)}`;
                const shortCode = `LOC-${String(i + 1).padStart(3, '0')}`;
                await connection.query(
                    `INSERT INTO locations (warehouse_id, name, short_code, location_type, is_active, created_by)
                     VALUES (?, ?, ?, ?, TRUE, ?)`,
                    [
                        warehouse.id,
                        locationName,
                        shortCode,
                        randomItem(locationTypes),
                        userId
                    ]
                );
            }
            
            // Refresh locations
            const [newLocations] = await connection.query('SELECT id, warehouse_id FROM locations WHERE is_active = TRUE');
            locations.push(...newLocations.slice(locations.length));
        }

        // Generate additional products if needed
        if (products.length < 20) {
            console.log('Creating additional products...');
            const productNames = [
                'Laptop Computer', 'Desktop Monitor', 'Keyboard', 'Mouse', 'Webcam',
                'USB Cable', 'HDMI Cable', 'Power Adapter', 'Headphones', 'Speaker',
                'Tablet', 'Smartphone', 'Charger', 'Battery', 'Memory Card',
                'External Hard Drive', 'SSD Drive', 'Router', 'Switch', 'Modem'
            ];
            const skuPrefixes = ['ELEC', 'COMP', 'ACC', 'CAB', 'NET'];
            
            for (let i = products.length; i < 20; i++) {
                const categoryId = categories.length > 0 ? randomItem(categories).id : null;
                await connection.query(
                    `INSERT INTO products (name, sku, description, category_id, unit_of_measure, 
                     reorder_level, reorder_quantity, is_active, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
                    [
                        productNames[i] || `Product ${i + 1}`,
                        `${randomItem(skuPrefixes)}-${String(i + 1).padStart(4, '0')}`,
                        `Description for ${productNames[i] || `Product ${i + 1}`}`,
                        categoryId,
                        randomItem(['pcs', 'units', 'boxes', 'pallets']),
                        randomInt(10, 50),
                        randomInt(50, 200),
                        userId
                    ]
                );
            }
            
            // Refresh products
            const [newProducts] = await connection.query('SELECT id FROM products WHERE is_active = TRUE');
            products.push(...newProducts.slice(products.length));
        }

        // Generate additional contacts if needed
        if (contacts.length < 5) {
            console.log('Creating additional contacts...');
            const contactNames = [
                'ABC Suppliers Inc.', 'XYZ Distributors', 'Global Trading Co.',
                'Tech Solutions Ltd.', 'Industrial Supply Co.'
            ];
            const contactTypes = ['supplier', 'customer', 'vendor'];
            
            for (let i = contacts.length; i < 5; i++) {
                await connection.query(
                    `INSERT INTO contacts (name, contact_type, email, phone, address, is_active, created_by)
                     VALUES (?, ?, ?, ?, ?, TRUE, ?)`,
                    [
                        contactNames[i] || `Contact ${i + 1}`,
                        randomItem(contactTypes),
                        `contact${i + 1}@example.com`,
                        `+1-${randomInt(200, 999)}-${randomInt(200, 999)}-${randomInt(1000, 9999)}`,
                        `${randomInt(100, 999)} Business St, ${randomItem(['New York', 'Los Angeles', 'Chicago'])}, ${randomItem(['NY', 'CA', 'IL'])} ${randomInt(10000, 99999)}`,
                        userId
                    ]
                );
            }
            
            // Refresh contacts
            const [newContacts] = await connection.query('SELECT id FROM contacts WHERE is_active = TRUE');
            contacts.push(...newContacts.slice(contacts.length));
        }

        console.log('Creating completed operations and movements...');

        // Create completed operations (these will generate movements)
        const operationTypes = ['receipt', 'delivery', 'transfer', 'adjustment'];
        const completedOperations = [];

        // Track sequences per warehouse+operation_type combination
        const sequenceTracker = {};
        const getNextSequence = (warehouseCode, operationType) => {
            const key = `${warehouseCode}_${operationType}`;
            if (!sequenceTracker[key]) {
                // Get current sequence from database or start at 0
                sequenceTracker[key] = 0;
            }
            sequenceTracker[key]++;
            return sequenceTracker[key];
        };

        // Initialize sequences from database
        const [existingSequences] = await connection.query(
            'SELECT warehouse_code, operation_type, sequence_number FROM reference_sequences'
        );
        for (const seq of existingSequences) {
            const key = `${seq.warehouse_code}_${seq.operation_type}`;
            sequenceTracker[key] = seq.sequence_number || 0;
        }

        // Create 30-50 completed operations
        const numOperations = randomInt(30, 50);
        
        for (let i = 0; i < numOperations; i++) {
            const operationType = randomItem(operationTypes);
            let fromLocationId = null;
            let toLocationId = null;
            let contactId = null;

            // Determine locations based on operation type
            if (operationType === 'receipt') {
                toLocationId = randomItem(locations).id;
                contactId = randomItem(contacts).id;
            } else if (operationType === 'delivery') {
                fromLocationId = randomItem(locations).id;
                contactId = randomItem(contacts).id;
            } else if (operationType === 'transfer') {
                const fromLoc = randomItem(locations);
                fromLocationId = fromLoc.id;
                // Find a different location in the same or different warehouse
                const toLoc = locations.find(l => l.id !== fromLoc.id);
                toLocationId = toLoc ? toLoc.id : randomItem(locations).id;
            } else if (operationType === 'adjustment') {
                toLocationId = randomItem(locations).id;
            }

            // Get warehouse code for reference
            const locationId = toLocationId || fromLocationId;
            const location = locations.find(l => l.id === locationId);
            const warehouse = warehouses.find(w => w.id === location.warehouse_id);
            const warehouseCode = warehouse ? warehouse.short_code : 'WH';

            // Generate unique reference using stored procedure or fallback
            let reference;
            try {
                await connection.query('CALL sp_generate_reference(?, ?, @ref)', [warehouseCode, operationType]);
                const [refs] = await connection.query('SELECT @ref as reference');
                reference = refs[0].reference;
                // Update sequence tracker with the generated reference
                const refMatch = reference.match(/\/(\d+)$/);
                if (refMatch) {
                    const seqNum = parseInt(refMatch[1]);
                    const key = `${warehouseCode}_${operationType}`;
                    if (!sequenceTracker[key] || sequenceTracker[key] < seqNum) {
                        sequenceTracker[key] = seqNum;
                    }
                }
            } catch (error) {
                // Fallback if stored procedure fails - use sequence tracker
                const refSequence = getNextSequence(warehouseCode, operationType);
                const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : 
                              operationType === 'transfer' ? 'TRF' : 'ADJ';
                reference = `${warehouseCode}/${prefix}/${String(refSequence).padStart(4, '0')}`;
            }

            // Create operation (with duplicate reference handling)
            const scheduledDate = getRandomDate(randomInt(0, 60));
            const completedDate = getRandomDate(randomInt(0, 30));

            let opResult;
            let attempts = 0;
            const maxAttempts = 5;
            
            while (attempts < maxAttempts) {
                try {
                    // Check if reference already exists
                    const [existing] = await connection.query(
                        'SELECT id FROM operations WHERE reference = ?',
                        [reference]
                    );
                    
                    if (existing.length > 0) {
                        // Reference exists, generate a new one
                        try {
                            await connection.query('CALL sp_generate_reference(?, ?, @ref)', [warehouseCode, operationType]);
                            const [refs] = await connection.query('SELECT @ref as reference');
                            reference = refs[0].reference;
                        } catch (error) {
                            // Fallback: add timestamp to make it unique
                            const timestamp = Date.now().toString().slice(-6);
                            const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : 
                                          operationType === 'transfer' ? 'TRF' : 'ADJ';
                            reference = `${warehouseCode}/${prefix}/${timestamp}`;
                        }
                        attempts++;
                        continue;
                    }
                    
                    [opResult] = await connection.query(
                        `INSERT INTO operations 
                         (reference, operation_type, from_location_id, to_location_id, contact_id,
                          responsible_user_id, scheduled_date, status, completed_date, created_by)
                         VALUES (?, ?, ?, ?, ?, ?, ?, 'done', ?, ?)`,
                        [
                            reference,
                            operationType,
                            fromLocationId,
                            toLocationId,
                            contactId,
                            userId,
                            scheduledDate,
                            completedDate,
                            userId
                        ]
                    );
                    break; // Success, exit loop
                } catch (error) {
                    if (error.code === 'ER_DUP_ENTRY') {
                        // Duplicate reference, generate a new one
                        try {
                            await connection.query('CALL sp_generate_reference(?, ?, @ref)', [warehouseCode, operationType]);
                            const [refs] = await connection.query('SELECT @ref as reference');
                            reference = refs[0].reference;
                        } catch (spError) {
                            // Fallback: add timestamp to make it unique
                            const timestamp = Date.now().toString().slice(-6);
                            const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : 
                                          operationType === 'transfer' ? 'TRF' : 'ADJ';
                            reference = `${warehouseCode}/${prefix}/${timestamp}`;
                        }
                        attempts++;
                        if (attempts >= maxAttempts) {
                            throw new Error(`Failed to generate unique reference after ${maxAttempts} attempts`);
                        }
                    } else {
                        throw error; // Re-throw non-duplicate errors
                    }
                }
            }

            const operationId = opResult.insertId;

            // Add 1-5 items to each operation
            const numItems = randomInt(1, 5);
            const selectedProducts = [];
            for (let j = 0; j < numItems; j++) {
                let product = randomItem(products);
                // Avoid duplicate products in same operation
                while (selectedProducts.includes(product.id)) {
                    product = randomItem(products);
                }
                selectedProducts.push(product.id);

                const quantity = randomInt(1, 100);
                const unitCost = parseFloat((Math.random() * 1000 + 10).toFixed(2));

                await connection.query(
                    `INSERT INTO operation_items (operation_id, product_id, quantity, unit_cost)
                     VALUES (?, ?, ?, ?)`,
                    [operationId, product.id, quantity, unitCost]
                );

                // Create stock movement
                const movementType = operationType === 'receipt' ? 'in' : 
                                   operationType === 'delivery' ? 'out' :
                                   operationType === 'transfer' ? 'transfer' : 'adjustment';

                await connection.query(
                    `INSERT INTO stock_movements 
                     (operation_id, product_id, from_location_id, to_location_id,
                      movement_type, quantity, unit_cost, reference, movement_date, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        operationId,
                        product.id,
                        fromLocationId,
                        toLocationId,
                        movementType,
                        quantity,
                        unitCost,
                        reference,
                        completedDate,
                        userId
                    ]
                );

                // Update stock inventory
                if (toLocationId && (movementType === 'in' || movementType === 'transfer')) {
                    // Check if stock exists
                    const [stock] = await connection.query(
                        `SELECT quantity_on_hand FROM stock_inventory 
                         WHERE product_id = ? AND location_id = ?`,
                        [product.id, toLocationId]
                    );

                    const currentQty = stock.length > 0 ? parseFloat(stock[0].quantity_on_hand) : 0;
                    const newQty = currentQty + quantity;

                    await connection.query(
                        `INSERT INTO stock_inventory (product_id, location_id, quantity_on_hand, last_movement_at)
                         VALUES (?, ?, ?, ?)
                         ON DUPLICATE KEY UPDATE
                         quantity_on_hand = ?,
                         last_movement_at = ?`,
                        [product.id, toLocationId, newQty, completedDate, newQty, completedDate]
                    );
                }

                if (fromLocationId && (movementType === 'out' || movementType === 'transfer')) {
                    const [stock] = await connection.query(
                        `SELECT quantity_on_hand FROM stock_inventory 
                         WHERE product_id = ? AND location_id = ?`,
                        [product.id, fromLocationId]
                    );

                    const currentQty = stock.length > 0 ? parseFloat(stock[0].quantity_on_hand) : 0;
                    const newQty = Math.max(0, currentQty - quantity);

                    await connection.query(
                        `INSERT INTO stock_inventory (product_id, location_id, quantity_on_hand, last_movement_at)
                         VALUES (?, ?, ?, ?)
                         ON DUPLICATE KEY UPDATE
                         quantity_on_hand = ?,
                         last_movement_at = ?`,
                        [product.id, fromLocationId, newQty, completedDate, newQty, completedDate]
                    );
                }
            }

            completedOperations.push(operationId);
        }

        // Create some draft and ready operations for variety
        console.log('Creating draft and ready operations...');
        for (let i = 0; i < 10; i++) {
            const operationType = randomItem(['receipt', 'delivery', 'transfer']);
            let fromLocationId = null;
            let toLocationId = null;

            if (operationType === 'receipt') {
                toLocationId = randomItem(locations).id;
            } else if (operationType === 'delivery') {
                fromLocationId = randomItem(locations).id;
            } else {
                const fromLoc = randomItem(locations);
                fromLocationId = fromLoc.id;
                const toLoc = locations.find(l => l.id !== fromLoc.id);
                toLocationId = toLoc ? toLoc.id : randomItem(locations).id;
            }

            const locationId = toLocationId || fromLocationId;
            const location = locations.find(l => l.id === locationId);
            const warehouse = warehouses.find(w => w.id === location.warehouse_id);
            const warehouseCode = warehouse ? warehouse.short_code : 'WH';

            // Generate unique reference using stored procedure or fallback
            let reference;
            try {
                await connection.query('CALL sp_generate_reference(?, ?, @ref)', [warehouseCode, operationType]);
                const [refs] = await connection.query('SELECT @ref as reference');
                reference = refs[0].reference;
                // Update sequence tracker
                const refMatch = reference.match(/\/(\d+)$/);
                if (refMatch) {
                    const seqNum = parseInt(refMatch[1]);
                    const key = `${warehouseCode}_${operationType}`;
                    if (!sequenceTracker[key] || sequenceTracker[key] < seqNum) {
                        sequenceTracker[key] = seqNum;
                    }
                }
            } catch (error) {
                // Fallback if stored procedure fails - use sequence tracker
                const refSequence = getNextSequence(warehouseCode, operationType);
                const prefix = operationType === 'receipt' ? 'IN' : operationType === 'delivery' ? 'OUT' : 'TRF';
                reference = `${warehouseCode}/${prefix}/${String(refSequence).padStart(4, '0')}`;
            }

            const status = randomItem(['draft', 'ready']);
            const scheduledDate = getRandomDate(randomInt(-10, 30));

            const [opResult] = await connection.query(
                `INSERT INTO operations 
                 (reference, operation_type, from_location_id, to_location_id,
                  responsible_user_id, scheduled_date, status, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    reference,
                    operationType,
                    fromLocationId,
                    toLocationId,
                    userId,
                    scheduledDate,
                    status,
                    userId
                ]
            );

            const operationId = opResult.insertId;
            const numItems = randomInt(1, 3);

            for (let j = 0; j < numItems; j++) {
                const product = randomItem(products);
                const quantity = randomInt(1, 50);
                const unitCost = parseFloat((Math.random() * 500 + 10).toFixed(2));

                await connection.query(
                    `INSERT INTO operation_items (operation_id, product_id, quantity, unit_cost)
                     VALUES (?, ?, ?, ?)`,
                    [operationId, product.id, quantity, unitCost]
                );
            }
        }

        // Update reference sequences based on what we actually used
        console.log('Updating reference sequences...');
        for (const [key, sequence] of Object.entries(sequenceTracker)) {
            const [warehouseCode, operationType] = key.split('_');
            await connection.query(
                `INSERT INTO reference_sequences (warehouse_code, operation_type, sequence_number)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE sequence_number = GREATEST(sequence_number, ?)`,
                [warehouseCode, operationType, sequence, sequence]
            );
        }

        console.log('\n✅ Bulk seed data created successfully!');
        console.log(`   - Created ${completedOperations.length} completed operations`);
        console.log(`   - Created ${completedOperations.length} stock movements`);
        console.log(`   - Created 10 additional draft/ready operations`);
        console.log(`   - Updated stock inventory for all locations`);
        console.log('\nYou can now view movements in the Move History page!');

    } catch (error) {
        console.error('Error seeding bulk data:', error);
        throw error;
    } finally {
        if (connection) {
            await connection.end();
            console.log('Database connection closed.');
        }
    }
}

// Run the seed script
seedBulkData()
    .then(() => {
        console.log('\n✨ Seed script completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ Seed script failed:', error);
        process.exit(1);
    });

