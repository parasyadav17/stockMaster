import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Box,
    Drawer,
    AppBar,
    Toolbar,
    List,
    Typography,
    Divider,
    IconButton,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Avatar,
    Menu,
    MenuItem,
    Chip
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InventoryIcon from '@mui/icons-material/Inventory';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ContactsIcon from '@mui/icons-material/Contacts';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HistoryIcon from '@mui/icons-material/History';
import SettingsIcon from '@mui/icons-material/Settings';
import PeopleIcon from '@mui/icons-material/People';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { getRoleDisplayName } from '../utils/permissions';

const drawerWidth = 240;

// All possible menu items with their permission requirements
const allMenuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/', permission: 'dashboard.view_all' },
    { text: 'Products', icon: <InventoryIcon />, path: '/products', permission: 'products.read' },
    { text: 'Warehouses', icon: <WarehouseIcon />, path: '/warehouses', permission: 'warehouses.read' },
    { text: 'Locations', icon: <LocationOnIcon />, path: '/locations', permission: 'locations.read' },
    { text: 'Contacts', icon: <ContactsIcon />, path: '/contacts', permission: 'contacts.read' },
    { text: 'Operations', icon: <AssignmentIcon />, path: '/operations', permission: 'operations.read' },
    { text: 'Move History', icon: <HistoryIcon />, path: '/movements', permission: 'operations.read' },
    { text: 'Users', icon: <PeopleIcon />, path: '/users', permission: 'users.read' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings', permission: 'settings.read' }
];

export default function Layout({ children }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();
    const { can } = usePermissions();
    
    // Filter menu items based on permissions
    const menuItems = allMenuItems.filter(item => {
        // Dashboard is special - staff can see assigned tasks
        if (item.path === '/') {
            return can('dashboard.view_all') || can('dashboard.view_assigned_tasks');
        }
        return can(item.permission);
    });

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const handleMenuOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const drawer = (
        <Box>
            <Toolbar>
                <Typography variant="h6" noWrap component="div">
                    StockMaster
                </Typography>
            </Toolbar>
            <Divider />
            <List>
                {menuItems.map((item) => (
                    <ListItem key={item.text} disablePadding>
                        <ListItemButton
                            selected={location.pathname === item.path}
                            onClick={() => {
                                navigate(item.path);
                                setMobileOpen(false);
                            }}
                        >
                            <ListItemIcon>{item.icon}</ListItemIcon>
                            <ListItemText primary={item.text} />
                        </ListItemButton>
                    </ListItem>
                ))}
            </List>
        </Box>
    );

    return (
        <Box sx={{ display: 'flex' }}>
            <AppBar
                position="fixed"
                sx={{
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    ml: { sm: `${drawerWidth}px` }
                }}
            >
                <Toolbar>
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2, display: { sm: 'none' } }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
                        Inventory Management System
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {user?.role && (
                            <Chip 
                                label={getRoleDisplayName(user.role)} 
                                size="small" 
                                color={
                                    user.role === 'admin' ? 'primary' : 
                                    user.role === 'manager' ? 'success' : 'warning'
                                }
                                sx={{ fontWeight: 'bold' }}
                            />
                        )}
                        <Typography variant="body2">{user?.full_name || user?.login_id}</Typography>
                        <IconButton onClick={handleMenuOpen} color="inherit">
                            <Avatar sx={{ width: 32, height: 32 }}>
                                {user?.login_id?.charAt(0).toUpperCase()}
                            </Avatar>
                        </IconButton>
                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={handleMenuClose}
                        >
                            <MenuItem onClick={() => { handleMenuClose(); navigate('/profile'); }}>
                                <AccountCircleIcon sx={{ mr: 1 }} />
                                My Profile
                            </MenuItem>
                            <Divider />
                            <MenuItem disabled>
                                <Typography variant="caption" color="textSecondary">
                                    Role: {user?.role ? getRoleDisplayName(user.role) : 'N/A'}
                                </Typography>
                            </MenuItem>
                            <MenuItem onClick={handleLogout}>
                                <LogoutIcon sx={{ mr: 1 }} />
                                Logout
                            </MenuItem>
                        </Menu>
                    </Box>
                </Toolbar>
            </AppBar>
            <Box
                component="nav"
                sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
            >
                <Drawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{
                        keepMounted: true
                    }}
                    sx={{
                        display: { xs: 'block', sm: 'none' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
                    }}
                >
                    {drawer}
                </Drawer>
                <Drawer
                    variant="permanent"
                    sx={{
                        display: { xs: 'none', sm: 'block' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
                    }}
                    open
                >
                    {drawer}
                </Drawer>
            </Box>
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: 3,
                    width: { sm: `calc(100% - ${drawerWidth}px)` }
                }}
            >
                <Toolbar />
                {children}
            </Box>
        </Box>
    );
}

