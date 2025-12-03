/**
 * Frontend Permission Utilities
 * Mirrors the backend permission system
 */

const PERMISSIONS = {
    admin: {
        // User Management
        'users.create': true,
        'users.read': true,
        'users.update': true,
        'users.delete': true,
        'users.assign_roles': true,
        'users.reset_access': true,
        
        // Product Management
        'products.create': true,
        'products.read': true,
        'products.update': true,
        'products.delete': true,
        'products.manage_categories': true,
        'products.set_reorder_rules': true,
        
        // Warehouse & Location
        'warehouses.create': true,
        'warehouses.read': true,
        'warehouses.update': true,
        'warehouses.delete': true,
        'locations.create': true,
        'locations.read': true,
        'locations.update': true,
        'locations.delete': true,
        
        // Operations
        'operations.create': true,
        'operations.read': true,
        'operations.update': true,
        'operations.delete': true,
        'operations.validate': true,
        'operations.complete': true,
        'operations.cancel': true,
        
        // Dashboard & Reports
        'dashboard.view_all': true,
        'dashboard.view_user_management': true,
        
        // System Settings
        'settings.read': true,
        'settings.update': true,
        
        // Contacts
        'contacts.create': true,
        'contacts.read': true,
        'contacts.update': true,
        'contacts.delete': true,
    },
    
    manager: {
        // User Management
        'users.create': false,
        'users.read': true,
        'users.update': false,
        'users.delete': false,
        'users.assign_roles': false,
        'users.reset_access': false,
        
        // Product Management
        'products.create': true,
        'products.read': true,
        'products.update': true,
        'products.delete': false,
        'products.manage_categories': false,
        'products.set_reorder_rules': true,
        
        // Warehouse & Location
        'warehouses.create': false,
        'warehouses.read': true,
        'warehouses.update': false,
        'warehouses.delete': false,
        'locations.create': false,
        'locations.read': true,
        'locations.update': false,
        'locations.delete': false,
        
        // Operations
        'operations.create': true,
        'operations.read': true,
        'operations.update': true,
        'operations.delete': false,
        'operations.validate': true,
        'operations.complete': true,
        'operations.cancel': true,
        
        // Dashboard & Reports
        'dashboard.view_all': true,
        'dashboard.view_user_management': false,
        
        // System Settings
        'settings.read': true,
        'settings.update': false,
        
        // Contacts
        'contacts.create': true,
        'contacts.read': true,
        'contacts.update': true,
        'contacts.delete': false,
    },
    
    staff: {
        // User Management
        'users.create': false,
        'users.read': false,
        'users.update': false,
        'users.delete': false,
        'users.assign_roles': false,
        'users.reset_access': false,
        
        // Product Management
        'products.create': false,
        'products.read': true,
        'products.update': false,
        'products.delete': false,
        'products.manage_categories': false,
        'products.set_reorder_rules': false,
        
        // Warehouse & Location
        'warehouses.create': false,
        'warehouses.read': true,
        'warehouses.update': false,
        'warehouses.delete': false,
        'locations.create': false,
        'locations.read': true,
        'locations.update': false,
        'locations.delete': false,
        
        // Operations
        'operations.create': false,
        'operations.read': true,
        'operations.update': true, // Can update quantities
        'operations.delete': false,
        'operations.validate': false,
        'operations.complete': false,
        'operations.cancel': false,
        
        // Dashboard & Reports
        'dashboard.view_all': false,
        'dashboard.view_user_management': false,
        'dashboard.view_assigned_tasks': true,
        
        // System Settings
        'settings.read': false,
        'settings.update': false,
        
        // Contacts
        'contacts.create': false,
        'contacts.read': true,
        'contacts.update': false,
        'contacts.delete': false,
    }
};

/**
 * Check if user has permission
 */
export const hasPermission = (userRole, permission) => {
    if (!userRole || !PERMISSIONS[userRole]) {
        return false;
    }
    return PERMISSIONS[userRole][permission] === true;
};

/**
 * Check if user has any of the permissions (OR logic)
 */
export const hasAnyPermission = (userRole, ...permissions) => {
    return permissions.some(permission => hasPermission(userRole, permission));
};

/**
 * Check if user has all permissions (AND logic)
 */
export const hasAllPermissions = (userRole, ...permissions) => {
    return permissions.every(permission => hasPermission(userRole, permission));
};

/**
 * Get role display name
 */
export const getRoleDisplayName = (role) => {
    const roleNames = {
        'admin': 'Administrator',
        'manager': 'Inventory Manager',
        'staff': 'Warehouse Staff'
    };
    return roleNames[role] || role;
};

/**
 * Check if user is admin
 */
export const isAdmin = (userRole) => {
    return userRole === 'admin';
};

/**
 * Check if user is manager or admin
 */
export const isManagerOrAdmin = (userRole) => {
    return userRole === 'admin' || userRole === 'manager';
};

/**
 * Check if user is staff
 */
export const isStaff = (userRole) => {
    return userRole === 'staff';
};

