# Role-Based Registration Implementation

## Overview

The registration page has been added back with role-based selection. Users can now register with their preferred role (Admin, Manager, or Staff) and are automatically logged in after successful registration.

## Features

### 1. Registration Form with Role Selection

- **Role Dropdown** with three options:
  - **Warehouse Staff** (Default) - View-only access, can update operation quantities
  - **Inventory Manager** - Operations management, product management
  - **Administrator** - Full system access

- Each role option shows:
  - Role icon
  - Role name
  - Brief description of permissions

### 2. Registration Fields

- **Role** (Required) - Dropdown selection
- **Login ID** (Required) - Minimum 3 characters
- **Email** (Required) - Valid email format
- **Full Name** (Optional)
- **Password** (Required) - Minimum 6 characters
- **Confirm Password** (Required) - Must match password

### 3. Automatic Login After Registration

After successful registration:
- User is automatically logged in
- JWT token is stored
- Role-based redirection:
  - **Admin** → Dashboard (`/`)
  - **Manager** → Operations page (`/operations`)
  - **Staff** → Operations page (`/operations`)

### 4. Form Validation

- Password match validation
- Minimum password length (6 characters)
- Minimum login ID length (3 characters)
- Email format validation
- Role selection required

## Backend Changes

### Updated Registration Route (`routes/auth.js`)

- Added `role` parameter validation
- Role must be one of: `admin`, `manager`, `staff`
- Default role is `staff` if not provided
- Returns user object with role for frontend redirection

### API Endpoint

```
POST /api/auth/register
Body: {
  login_id: string (min 3 chars),
  email: string (valid email),
  password: string (min 6 chars),
  full_name: string (optional),
  role: 'admin' | 'manager' | 'staff'
}
```

## Frontend Changes

### Login Page (`frontend/src/pages/LoginPage.js`)

- Added **Tabs** component with "Login" and "Register" tabs
- Registration form with role selection dropdown
- Form validation and error handling
- Automatic login and redirection after registration
- Link to switch back to login tab

### Auth Context (`frontend/src/contexts/AuthContext.js`)

- Updated `register()` function to return user object
- Better error handling for registration errors

## User Flow

### Registration Flow

1. User clicks "Register" tab
2. Selects role from dropdown
3. Fills in registration form
4. Submits form
5. Backend validates and creates user
6. User is automatically logged in
7. Redirected based on role

### Login Flow (Unchanged)

1. User clicks "Login" tab or uses quick login cards
2. Enters credentials
3. Logs in
4. Redirected based on role

## Role Selection Guidelines

### Warehouse Staff (Default)
- **Best for**: Warehouse workers, entry-level users
- **Permissions**: View products, view operations, update operation quantities
- **Cannot**: Create operations, validate operations, manage products

### Inventory Manager
- **Best for**: Operations managers, inventory supervisors
- **Permissions**: Create/update operations, manage products, validate operations
- **Cannot**: Delete products, manage warehouses/locations, system settings

### Administrator
- **Best for**: System administrators, IT managers
- **Permissions**: Full system access
- **Can**: Everything - user management, system settings, all CRUD operations

## Security Notes

⚠️ **Important**: In production, consider:
- Restricting role selection (only allow 'staff' by default)
- Requiring admin approval for manager/admin roles
- Adding email verification
- Adding additional validation

## Testing

### Test Registration

1. Go to login page
2. Click "Register" tab
3. Select a role (e.g., "Warehouse Staff")
4. Fill in:
   - Login ID: `testuser1`
   - Email: `test@example.com`
   - Full Name: `Test User`
   - Password: `password123`
   - Confirm Password: `password123`
5. Click "Register"
6. Should automatically log in and redirect

### Test Role-Based Access

After registration, verify:
- Role chip appears in header
- Menu items match role permissions
- Buttons/actions match role permissions
- Dashboard shows appropriate data

## Default Test Users

These users still exist for testing:
- **Admin**: `admin` / `admin123`
- **Manager**: `manager1` / `manager123`
- **Staff**: `staff1` / `staff123`

## Files Modified

1. `routes/auth.js` - Added role parameter to registration
2. `frontend/src/pages/LoginPage.js` - Added registration tab with role selection
3. `frontend/src/contexts/AuthContext.js` - Updated register function to return user

## Future Enhancements

- [ ] Email verification before account activation
- [ ] Admin approval required for manager/admin roles
- [ ] Password strength indicator
- [ ] Terms and conditions checkbox
- [ ] Profile picture upload during registration
- [ ] Organization/company selection

