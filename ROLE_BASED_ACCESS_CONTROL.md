# Role-Based Access Control (RBAC) Implementation

## Overview

StockMaster now implements comprehensive role-based access control with three distinct user roles:

1. **Admin / System Owner** - Full system access
2. **Inventory Manager** - Operational management with restrictions
3. **Warehouse Staff** - Limited operational access

## Backend Implementation

### Permission Middleware (`middleware/permissions.js`)

- Defines all permissions for each role
- Provides `requirePermission()`, `requireAnyPermission()`, and `requireAllPermissions()` middleware
- Used to protect API routes

### Protected Routes

#### Products (`routes/products.js`)
- ✅ **GET** `/products` - All roles can read
- ✅ **POST** `/products` - Admin & Manager only (requires `products.create`)
- ✅ **PUT** `/products/:id` - Admin & Manager only (requires `products.update`)
- ❌ **DELETE** - Not implemented (soft delete via `is_active`)

#### Warehouses (`routes/warehouses.js`)
- ✅ **GET** `/warehouses` - All roles can read
- ✅ **POST** `/warehouses` - Admin only (requires `warehouses.create`)
- ✅ **PUT** `/warehouses/:id` - Admin only (requires `warehouses.update`)

#### Locations (`routes/locations.js`)
- ✅ **GET** `/locations` - All roles can read
- ✅ **POST** `/locations` - Admin only (requires `locations.create`)
- ✅ **PUT** `/locations/:id` - Admin only (requires `locations.update`)

#### Operations (`routes/operations.js`)
- ✅ **GET** `/operations` - All roles can read
- ✅ **POST** `/operations` - Admin & Manager only (requires `operations.create`)
- ✅ **PUT** `/operations/:id` - Admin & Manager can update, Staff can update quantities only
- ✅ **POST** `/operations/:id/validate` - Admin & Manager only (requires `operations.validate`)
- ✅ **POST** `/operations/:id/complete` - Admin & Manager only (requires `operations.complete`)
- ✅ **POST** `/operations/:id/cancel` - Admin & Manager only (requires `operations.cancel`)

#### Contacts (`routes/contacts.js`)
- ✅ **GET** `/contacts` - All roles can read
- ✅ **POST** `/contacts` - Admin & Manager only (requires `contacts.create`)
- ✅ **PUT** `/contacts/:id` - Admin & Manager only (requires `contacts.update`)

## Frontend Implementation

### Permission Utilities (`frontend/src/utils/permissions.js`)

- Mirrors backend permission system
- Provides `hasPermission()`, `hasAnyPermission()`, `hasAllPermissions()`
- Helper functions: `isAdmin()`, `isManagerOrAdmin()`, `isStaff()`

### React Hook (`frontend/src/hooks/usePermissions.js`)

```javascript
const { can, isAdmin, isManager, isStaff } = usePermissions();

// Usage in components
{can('products.create') && <Button>Add Product</Button>}
{isAdmin && <AdminOnlyComponent />}
```

### Updated Components

#### Layout (`frontend/src/components/Layout.js`)
- Menu items filtered based on permissions
- Settings menu only visible to Admin & Manager
- All users can see Dashboard, Products, Operations, Move History

#### Products (`frontend/src/pages/Products.js`)
- ✅ "Add Product" button - Admin & Manager only
- ✅ "Edit" button - Admin & Manager only
- ✅ Staff can only view products

#### Operations (`frontend/src/pages/Operations.js`)
- ✅ "New Operation" button - Admin & Manager only
- ✅ "Validate" button - Admin & Manager only
- ✅ "Complete" button - Admin & Manager only
- ✅ "Cancel" button - Admin & Manager only
- ✅ Staff can view operations and update quantities (if assigned)

#### Warehouses (`frontend/src/pages/Warehouses.js`)
- ✅ "Add Warehouse" button - Admin only
- ✅ "Edit" button - Admin only
- ✅ Manager & Staff can only view

## Permission Matrix

| Feature | Admin | Manager | Staff |
|---------|-------|---------|-------|
| **User Management** |
| Create Users | ✅ | ❌ | ❌ |
| View Users | ✅ | ✅ | ❌ |
| Assign Roles | ✅ | ❌ | ❌ |
| **Product Management** |
| Create Products | ✅ | ✅ | ❌ |
| Update Products | ✅ | ✅ | ❌ |
| Delete Products | ✅ | ❌ | ❌ |
| View Products | ✅ | ✅ | ✅ |
| **Warehouse & Location** |
| Create Warehouse | ✅ | ❌ | ❌ |
| Update Warehouse | ✅ | ❌ | ❌ |
| View Warehouses | ✅ | ✅ | ✅ |
| Create Location | ✅ | ❌ | ❌ |
| Update Location | ✅ | ❌ | ❌ |
| View Locations | ✅ | ✅ | ✅ |
| **Operations** |
| Create Operations | ✅ | ✅ | ❌ |
| Update Operations | ✅ | ✅ | ✅* |
| Validate Operations | ✅ | ✅ | ❌ |
| Complete Operations | ✅ | ✅ | ❌ |
| Cancel Operations | ✅ | ✅ | ❌ |
| View Operations | ✅ | ✅ | ✅ |
| **Dashboard** |
| View All KPIs | ✅ | ✅ | ❌ |
| View Assigned Tasks | ✅ | ✅ | ✅ |
| **Settings** |
| View Settings | ✅ | ✅ | ❌ |
| Update Settings | ✅ | ❌ | ❌ |
| **Contacts** |
| Create Contacts | ✅ | ✅ | ❌ |
| Update Contacts | ✅ | ✅ | ❌ |
| View Contacts | ✅ | ✅ | ✅ |

*Staff can only update quantities, not create or validate operations

## Testing

### Test Users

Default users (from seed data):
- **Admin**: `admin` / `admin123`
- **Manager**: `manager1` / `manager123`
- **Staff**: `staff1` / `staff123`

### Testing Checklist

1. ✅ Login as Admin - Should see all menu items and all buttons
2. ✅ Login as Manager - Should NOT see:
   - User Management
   - Warehouse/Location Create buttons
   - Settings Update
   - Product Delete
3. ✅ Login as Staff - Should NOT see:
   - Product Create/Edit buttons
   - Operation Create/Validate/Complete buttons
   - Warehouse/Location Create/Edit buttons
   - Settings menu
4. ✅ API endpoints return 403 Forbidden for unauthorized actions
5. ✅ Frontend hides buttons/features based on role

## Future Enhancements

- [ ] Add user management page (Admin only)
- [ ] Add role assignment interface
- [ ] Add operation assignment to staff
- [ ] Add audit logging for permission-denied actions
- [ ] Add role-based dashboard customization

