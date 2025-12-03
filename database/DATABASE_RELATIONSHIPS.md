# StockMaster Database Relationships

## Overview
This document describes the industry-ready database relationships and foreign key constraints in the StockMaster system.

## Entity Relationship Diagram

```
users
  ├── warehouses (created_by)
  ├── locations (created_by)
  ├── products (created_by)
  ├── contacts (created_by)
  ├── operations (responsible_user_id, created_by)
  ├── stock_movements (created_by)
  └── otp_verifications (user_id)

warehouses
  └── locations (warehouse_id) [CASCADE DELETE]

locations
  ├── stock_inventory (location_id) [CASCADE DELETE]
  ├── operations (from_location_id, to_location_id) [SET NULL]
  ├── stock_movements (from_location_id, to_location_id) [SET NULL]
  └── locations (parent_location_id) [SET NULL - self-referential]

product_categories
  └── products (category_id) [SET NULL]

products
  ├── stock_inventory (product_id) [CASCADE DELETE]
  ├── operation_items (product_id) [RESTRICT DELETE]
  └── stock_movements (product_id) [RESTRICT DELETE]

contacts
  └── operations (contact_id) [SET NULL]

operations
  ├── operation_items (operation_id) [CASCADE DELETE]
  └── stock_movements (operation_id) [SET NULL]

reference_sequences
  └── (standalone - no foreign keys)
```

## Foreign Key Constraints

### 1. Users Table
- **created_by** in warehouses, locations, products, contacts: `ON DELETE SET NULL`
- **responsible_user_id** in operations: `ON DELETE RESTRICT` (cannot delete user with active operations)
- **created_by** in operations: `ON DELETE RESTRICT`
- **created_by** in stock_movements: `ON DELETE RESTRICT`
- **user_id** in otp_verifications: `ON DELETE CASCADE`

### 2. Warehouses Table
- **warehouse_id** in locations: `ON DELETE CASCADE` (deleting warehouse deletes all locations)

### 3. Locations Table
- **location_id** in stock_inventory: `ON DELETE CASCADE` (deleting location deletes stock records)
- **from_location_id** in operations: `ON DELETE SET NULL` (preserve operation history)
- **to_location_id** in operations: `ON DELETE SET NULL`
- **from_location_id** in stock_movements: `ON DELETE SET NULL`
- **to_location_id** in stock_movements: `ON DELETE SET NULL`
- **parent_location_id** in locations: `ON DELETE SET NULL` (self-referential)

### 4. Products Table
- **product_id** in stock_inventory: `ON DELETE CASCADE`
- **product_id** in operation_items: `ON DELETE RESTRICT` (cannot delete product in active operations)
- **product_id** in stock_movements: `ON DELETE RESTRICT` (preserve movement history)

### 5. Operations Table
- **operation_id** in operation_items: `ON DELETE CASCADE` (deleting operation deletes items)
- **operation_id** in stock_movements: `ON DELETE SET NULL` (preserve movement history)

### 6. Contacts Table
- **contact_id** in operations: `ON DELETE SET NULL` (preserve operation history)

## Data Integrity Rules

1. **Cascade Deletes**: 
   - Deleting a warehouse deletes all its locations
   - Deleting a location deletes all stock inventory at that location
   - Deleting an operation deletes all its items
   - Deleting a user deletes all their OTP verifications

2. **Restrict Deletes**:
   - Cannot delete a user who has created operations or movements
   - Cannot delete a product that is referenced in operations or movements

3. **Set Null on Delete**:
   - Deleting a location sets location references to NULL in operations (preserves history)
   - Deleting a contact sets contact reference to NULL in operations
   - Deleting a user sets created_by to NULL in warehouses, locations, products, contacts

## Indexes for Performance

All foreign key columns are indexed for optimal join performance:
- `idx_warehouse_id` on locations
- `idx_location_id` on stock_inventory
- `idx_product_id` on stock_inventory, operation_items, stock_movements
- `idx_operation_id` on operation_items, stock_movements
- `idx_from_location`, `idx_to_location` on operations and stock_movements
- `idx_contact_id` on operations
- `idx_responsible`, `idx_created_by` on operations

## Unique Constraints

1. **users**: `login_id` UNIQUE, `email` UNIQUE
2. **warehouses**: `short_code` UNIQUE
3. **locations**: `(warehouse_id, short_code)` UNIQUE (code unique within warehouse)
4. **products**: `sku` UNIQUE
5. **product_categories**: `code` UNIQUE
6. **operations**: `reference` UNIQUE
7. **stock_inventory**: `(product_id, location_id)` UNIQUE (one stock record per product-location)
8. **reference_sequences**: `(warehouse_code, operation_type)` UNIQUE
9. **system_settings**: `setting_key` UNIQUE
10. **contacts**: No unique constraint (multiple contacts can have same name)

## Best Practices

1. Always use transactions for operations that affect multiple tables
2. Use stored procedures for critical operations (stock updates, operation completion)
3. Never delete records directly - use soft deletes (is_active flag) when possible
4. Maintain referential integrity through foreign keys
5. Use indexes on frequently queried columns
6. Regular database backups are essential

