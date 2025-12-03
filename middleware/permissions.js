/**
 * Role-Based Permissions Middleware
 * Defines what each role can do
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
        'products.delete': false, // Cannot delete
        'products.manage_categories': false,
        'products.set_reorder_rules': true,
        
        // Warehouse & Location
        'warehouses.create': false, // Admin only
        'warehouses.read': true,
        'warehouses.update': false,
        'warehouses.delete': false,
        'locations.create': false, // Admin only
        'locations.read': true,
        'locations.update': false,
        'locations.delete': false,
        
        // Operations
        'operations.create': true,
        'operations.read': true,
        'operations.update': true,
        'operations.delete': false, // Cannot delete historical records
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
        'products.read': true, // View only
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
        
        // Operations - Limited access
        'operations.create': false, // Cannot create
        'operations.read': true, // View assigned only
        'operations.update': true, // Update quantities only
        'operations.delete': false,
        'operations.validate': false, // Cannot validate
        'operations.complete': false, // Cannot complete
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
const hasPermission = (userRole, permission) => {
    if (!userRole || !PERMISSIONS[userRole]) {
        return false;
    }
    return PERMISSIONS[userRole][permission] === true;
};

/**
 * Middleware to check permission
 */
const requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        if (!hasPermission(req.user.role, permission)) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to perform this action' 
            });
        }

        next();
    };
};

/**
 * Check multiple permissions (OR logic - any one is enough)
 */
const requireAnyPermission = (...permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const hasAny = permissions.some(permission => hasPermission(req.user.role, permission));
        
        if (!hasAny) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to perform this action' 
            });
        }

        next();
    };
};

/**
 * Check multiple permissions (AND logic - all required)
 */
const requireAllPermissions = (...permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        const hasAll = permissions.every(permission => hasPermission(req.user.role, permission));
        
        if (!hasAll) {
            return res.status(403).json({ 
                success: false, 
                message: 'You do not have permission to perform this action' 
            });
        }

        next();
    };
};

module.exports = {
    PERMISSIONS,
    hasPermission,
    requirePermission,
    requireAnyPermission,
    requireAllPermissions
};

