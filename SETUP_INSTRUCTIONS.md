# StockMaster Setup Instructions

## Database Setup

### Step 1: Initialize Database

Run the database initialization script:

```bash
npm run init-db
```

This will:
1. Create the `stockmaster` database (if it doesn't exist)
2. Create all tables with proper foreign key relationships
3. Create stored procedures for critical operations
4. Load seed data with sample warehouses, locations, products, and contacts

### Step 2: Verify Database Connection

Check your `.env` file has the correct database credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=stockmaster
JWT_SECRET=your_secret_key
```

### Step 3: Test Default Login

After initialization, you can login with:
- **Login ID**: `admin`
- **Password**: `admin123`

**Important**: Change these credentials in production!

## Database Relationships

The database is designed with industry-ready relationships:

### Key Relationships:
1. **Warehouses → Locations**: One-to-Many (CASCADE DELETE)
2. **Locations → Stock Inventory**: One-to-Many (CASCADE DELETE)
3. **Products → Stock Inventory**: One-to-Many (CASCADE DELETE)
4. **Operations → Operation Items**: One-to-Many (CASCADE DELETE)
5. **Operations → Stock Movements**: One-to-Many (SET NULL on delete)
6. **Users → All Entities**: Many-to-One (SET NULL or RESTRICT based on importance)

### Foreign Key Constraints:
- **CASCADE DELETE**: Deleting parent deletes children (warehouse→locations, location→stock)
- **RESTRICT DELETE**: Prevents deletion if child records exist (users with operations)
- **SET NULL**: Preserves history when parent is deleted (locations in operations)

## Troubleshooting

### Dashboard Not Loading
1. Check if database is initialized: `npm run init-db`
2. Verify database connection in `.env`
3. Check server logs for SQL errors
4. Ensure seed data was loaded (warehouses, locations exist)

### Warehouses Not Showing in Location Form
1. Verify warehouses exist in database
2. Check API endpoint: `GET /api/warehouses?is_active=true`
3. Check browser console for API errors
4. Ensure warehouses are active (`is_active = TRUE`)

### No Data in Operations/Move History
1. This is normal if no operations have been created yet
2. Create a receipt or delivery operation to generate data
3. Complete an operation to see it in move history
4. Check that operations have been completed (status = 'done')

### Database Connection Issues
1. Verify MySQL is running
2. Check database credentials in `.env`
3. Ensure database `stockmaster` exists
4. Check user permissions

## Re-initializing Database

To reset the database completely:

```sql
DROP DATABASE IF EXISTS stockmaster;
```

Then run:
```bash
npm run init-db
```

## Production Checklist

Before deploying to production:

1. ✅ Change default admin password
2. ✅ Update JWT_SECRET to a strong random value
3. ✅ Set proper database credentials
4. ✅ Configure email service for OTP
5. ✅ Enable HTTPS
6. ✅ Set up database backups
7. ✅ Review and adjust foreign key constraints if needed
8. ✅ Test all workflows (receipt, delivery, transfer, adjustment)

## Database Schema Overview

See `database/DATABASE_RELATIONSHIPS.md` for detailed relationship documentation.

