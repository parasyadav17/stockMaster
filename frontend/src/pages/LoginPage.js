import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Paper,
    Box,
    TextField,
    Button,
    Typography,
    Alert,
    Card,
    CardContent,
    CardActions,
    Chip,
    Divider,
    Grid,
    Tabs,
    Tab,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from '@mui/material';
import {
    AdminPanelSettings as AdminIcon,
    SupervisorAccount as ManagerIcon,
    Badge as StaffIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getRoleDisplayName } from '../utils/permissions';

function TabPanel({ children, value, index }) {
    return (
        <div role="tabpanel" hidden={value !== index}>
            {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
        </div>
    );
}

export default function LoginPage() {
    const [tab, setTab] = useState(0);
    const [loginId, setLoginId] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    // Registration form state
    const [regLoginId, setRegLoginId] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regConfirmPassword, setRegConfirmPassword] = useState('');
    const [regFullName, setRegFullName] = useState('');
    
    const { login, register, user, logout } = useAuth();
    const navigate = useNavigate();

    // If user is already logged in, redirect them to their dashboard
    useEffect(() => {
        if (user) {
            const userRole = user.role;
            if (userRole === 'admin') {
                navigate('/', { replace: true });
            } else if (userRole === 'manager' || userRole === 'staff') {
                navigate('/operations', { replace: true });
            } else {
                navigate('/', { replace: true });
            }
        }
    }, [user, navigate]);

    // Clear form when switching between login/register tabs
    useEffect(() => {
        if (tab === 0) {
            // Login tab - clear login form
            setLoginId('');
            setPassword('');
        } else {
            // Register tab - clear registration form
            setRegLoginId('');
            setRegEmail('');
            setRegPassword('');
            setRegConfirmPassword('');
            setRegFullName('');
        }
        setError('');
    }, [tab]);

    const handleLogin = async (e) => {
        e.preventDefault();
        
        // If already logged in, logout first
        if (user) {
            logout();
            // Wait a bit for logout to complete
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        setError('');
        setLoading(true);
        const result = await login(loginId, password);
        setLoading(false);
        if (result.success) {
            // Role-based redirection
            const userRole = result.user?.role;
            if (userRole === 'admin') {
                navigate('/', { replace: true });
            } else if (userRole === 'manager') {
                navigate('/operations', { replace: true });
            } else if (userRole === 'staff') {
                navigate('/operations', { replace: true });
            } else {
                navigate('/', { replace: true });
            }
        } else {
            setError(result.message);
        }
    };

    // Quick login for demo/testing
    const handleQuickLogin = async (role) => {
        // If already logged in, logout first
        if (user) {
            logout();
            // Wait a bit for logout to complete
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        setError('');
        setLoading(true);
        
        const credentials = {
            admin: { loginId: 'admin', password: 'admin123' },
            manager: { loginId: 'manager1', password: 'manager123' },
            staff: { loginId: 'staff1', password: 'staff123' }
        };
        
        const creds = credentials[role];
        if (!creds) return;
        
        setLoginId(creds.loginId);
        setPassword(''); // Clear password field
        const result = await login(creds.loginId, creds.password);
        setLoading(false);
        
        if (result.success) {
            // Role-based redirection
            if (role === 'admin') {
                navigate('/', { replace: true });
            } else {
                navigate('/operations', { replace: true });
            }
        } else {
            setError(result.message);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        
        // Validation
        if (regPassword !== regConfirmPassword) {
            setError('Passwords do not match');
            return;
        }
        
        if (regPassword.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }
        
        setLoading(true);
        // All new registrations default to 'staff' role
        const result = await register({
            login_id: regLoginId,
            email: regEmail,
            password: regPassword,
            full_name: regFullName,
            role: 'staff' // Always default to staff - admin will change roles later
        });
        setLoading(false);
        
        if (result.success) {
            // All new users are staff, redirect to operations
            navigate('/operations', { replace: true });
        } else {
            setError(result.message);
        }
    };

    return (
        <Container maxWidth="sm">
            <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center' }}>
                <Paper elevation={3} sx={{ width: '100%' }}>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                        <Tabs value={tab} onChange={(e, newValue) => setTab(newValue)}>
                            <Tab label="Login" />
                            <Tab label="Register" />
                        </Tabs>
                    </Box>
                    {error && (
                        <Alert severity="error" sx={{ m: 2 }} onClose={() => setError('')}>
                            {error}
                        </Alert>
                    )}
                    {user && (
                        <Alert severity="info" sx={{ m: 2 }} action={
                            <Button color="inherit" size="small" onClick={() => { logout(); setError(''); }}>
                                Logout
                            </Button>
                        }>
                            You are already logged in as <strong>{user.full_name || user.login_id}</strong> ({getRoleDisplayName(user.role)}). 
                            Please logout first to login as a different user.
                        </Alert>
                    )}
                    <TabPanel value={tab} index={0}>
                        {/* Quick Login Cards for Demo */}
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                                Quick Login (Demo)
                            </Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={4}>
                                    <Card 
                                        sx={{ 
                                            cursor: user ? 'not-allowed' : 'pointer',
                                            opacity: user ? 0.6 : 1,
                                            '&:hover': { boxShadow: user ? 0 : 3 },
                                            border: '1px solid',
                                            borderColor: 'primary.main'
                                        }}
                                        onClick={() => !user && handleQuickLogin('admin')}
                                    >
                                        <CardContent sx={{ textAlign: 'center', pb: 1 }}>
                                            <AdminIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                                            <Typography variant="h6" gutterBottom>
                                                Administrator
                                            </Typography>
                                            <Chip label="Full Access" color="primary" size="small" />
                                        </CardContent>
                                        <CardActions sx={{ justifyContent: 'center', pt: 0 }}>
                                            <Button size="small" disabled={loading || user}>
                                                Login as Admin
                                            </Button>
                                        </CardActions>
                                    </Card>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                    <Card 
                                        sx={{ 
                                            cursor: user ? 'not-allowed' : 'pointer',
                                            opacity: user ? 0.6 : 1,
                                            '&:hover': { boxShadow: user ? 0 : 3 },
                                            border: '1px solid',
                                            borderColor: 'success.main'
                                        }}
                                        onClick={() => !user && handleQuickLogin('manager')}
                                    >
                                        <CardContent sx={{ textAlign: 'center', pb: 1 }}>
                                            <ManagerIcon sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                                            <Typography variant="h6" gutterBottom>
                                                Manager
                                            </Typography>
                                            <Chip label="Operations" color="success" size="small" />
                                        </CardContent>
                                        <CardActions sx={{ justifyContent: 'center', pt: 0 }}>
                                            <Button size="small" disabled={loading || user}>
                                                Login as Manager
                                            </Button>
                                        </CardActions>
                                    </Card>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                    <Card 
                                        sx={{ 
                                            cursor: user ? 'not-allowed' : 'pointer',
                                            opacity: user ? 0.6 : 1,
                                            '&:hover': { boxShadow: user ? 0 : 3 },
                                            border: '1px solid',
                                            borderColor: 'warning.main'
                                        }}
                                        onClick={() => !user && handleQuickLogin('staff')}
                                    >
                                        <CardContent sx={{ textAlign: 'center', pb: 1 }}>
                                            <StaffIcon sx={{ fontSize: 40, color: 'warning.main', mb: 1 }} />
                                            <Typography variant="h6" gutterBottom>
                                                Staff
                                            </Typography>
                                            <Chip label="View Only" color="warning" size="small" />
                                        </CardContent>
                                        <CardActions sx={{ justifyContent: 'center', pt: 0 }}>
                                            <Button size="small" disabled={loading || user}>
                                                Login as Staff
                                            </Button>
                                        </CardActions>
                                    </Card>
                                </Grid>
                            </Grid>
                        </Box>

                        <Divider sx={{ my: 3 }}>
                            <Typography variant="body2" color="textSecondary">
                                OR
                            </Typography>
                        </Divider>

                        <form onSubmit={handleLogin}>
                            <TextField
                                fullWidth
                                label="Login ID"
                                value={loginId}
                                onChange={(e) => setLoginId(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            <TextField
                                fullWidth
                                label="Password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                sx={{ mt: 2, mb: 2 }}
                                disabled={loading}
                            >
                                {loading ? 'Logging in...' : 'Login'}
                            </Button>
                        </form>
                    </TabPanel>
                    
                    <TabPanel value={tab} index={1}>
                        <Typography variant="h6" gutterBottom align="center">
                            Create New Account
                        </Typography>
                        <Alert severity="info" sx={{ mb: 2 }}>
                            All new accounts are created as <strong>Warehouse Staff</strong>. 
                            Role changes can be made by an Administrator after registration.
                        </Alert>
                        
                        <form onSubmit={handleRegister}>
                            <TextField
                                fullWidth
                                label="Login ID"
                                value={regLoginId}
                                onChange={(e) => setRegLoginId(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                                helperText="Minimum 3 characters"
                            />
                            
                            <TextField
                                fullWidth
                                label="Email"
                                type="email"
                                value={regEmail}
                                onChange={(e) => setRegEmail(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            
                            <TextField
                                fullWidth
                                label="Full Name"
                                value={regFullName}
                                onChange={(e) => setRegFullName(e.target.value)}
                                margin="normal"
                                disabled={loading}
                            />
                            
                            <TextField
                                fullWidth
                                label="Password"
                                type="password"
                                value={regPassword}
                                onChange={(e) => setRegPassword(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                                helperText="Minimum 6 characters"
                            />
                            
                            <TextField
                                fullWidth
                                label="Confirm Password"
                                type="password"
                                value={regConfirmPassword}
                                onChange={(e) => setRegConfirmPassword(e.target.value)}
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            
                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                sx={{ mt: 2, mb: 2 }}
                                disabled={loading}
                            >
                                {loading ? 'Registering...' : 'Register'}
                            </Button>
                            
                            <Typography variant="body2" color="textSecondary" align="center" sx={{ mt: 2 }}>
                                Already have an account?{' '}
                                <Button
                                    variant="text"
                                    size="small"
                                    onClick={() => setTab(0)}
                                    disabled={loading}
                                >
                                    Login here
                                </Button>
                            </Typography>
                        </form>
                    </TabPanel>
                </Paper>
            </Box>
        </Container>
    );
}

