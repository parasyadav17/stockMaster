# Bulk Seed Data Script

This script populates your StockMaster database with comprehensive test data including completed operations and stock movements.

## What It Does

The `seed-bulk-data.js` script creates:

1. **Additional Warehouses** (if needed) - Up to 5 warehouses
2. **Additional Locations** (if needed) - Up to 10 locations across warehouses
3. **Additional Products** (if needed) - Up to 20 products
4. **Additional Contacts** (if needed) - Up to 5 contacts
5. **Completed Operations** - 30-50 completed operations (receipts, deliveries, transfers, adjustments)
6. **Stock Movements** - Automatically created for each completed operation
7. **Stock Inventory** - Updated based on all movements
8. **Draft/Ready Operations** - 10 additional operations in draft or ready status

## Prerequisites

1. Database must be initialized (run `npm run init-db` first)
2. At least one user must exist in the database
3. Basic seed data should be loaded (warehouses, locations, products)

## Usage

Run the seed script:

```bash
npm run seed-bulk
```

Or directly:

```bash
node scripts/seed-bulk-data.js
```

## What You'll See

After running the script, you should see:

- ✅ Completed operations in the Operations page
- ✅ Stock movements in the Move History page
- ✅ Updated stock levels in Products and Dashboard
- ✅ Various operation statuses (draft, ready, done)

## Data Details

### Operations Created
- **Receipts**: Goods received from suppliers
- **Deliveries**: Goods delivered to customers
- **Transfers**: Stock moved between locations
- **Adjustments**: Stock adjustments

### Movements
Each completed operation automatically generates stock movements with:
- Movement type (in, out, transfer, adjustment)
- Product details
- From/To locations
- Quantities and costs
- Reference numbers
- Timestamps

### Dates
- Operations are dated randomly within the last 60 days
- Completed dates are within the last 30 days
- This creates a realistic timeline of activity

## Notes

- The script is **idempotent** - it checks for existing data and only adds what's needed
- It won't duplicate existing warehouses, locations, or products
- Reference sequences are updated to prevent conflicts
- Stock inventory is properly maintained based on all movements

## Troubleshooting

If you encounter errors:

1. **"No users found"**: Run `npm run init-db` first
2. **"Insufficient base data"**: Ensure basic seed data exists
3. **Database connection errors**: Check your `.env` file settings

## Resetting Data

To start fresh:

1. Drop and recreate the database
2. Run `npm run init-db`
3. Run `npm run seed-bulk`

This will give you a fully populated database with test data!

