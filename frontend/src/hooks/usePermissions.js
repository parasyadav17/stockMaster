import { useAuth } from '../contexts/AuthContext';
import { hasPermission, hasAnyPermission, hasAllPermissions, isAdmin, isManagerOrAdmin, isStaff } from '../utils/permissions';

/**
 * React Hook for Permission Checking
 * Usage: const { can, isAdmin, isManager, isStaff } = usePermissions();
 */
export const usePermissions = () => {
    const { user } = useAuth();
    const userRole = user?.role;

    return {
        // Check single permission
        can: (permission) => hasPermission(userRole, permission),
        
        // Check any permission (OR)
        canAny: (...permissions) => hasAnyPermission(userRole, ...permissions),
        
        // Check all permissions (AND)
        canAll: (...permissions) => hasAllPermissions(userRole, ...permissions),
        
        // Role checks
        isAdmin: isAdmin(userRole),
        isManager: userRole === 'manager',
        isStaff: isStaff(userRole),
        isManagerOrAdmin: isManagerOrAdmin(userRole),
        
        // User role
        role: userRole
    };
};

