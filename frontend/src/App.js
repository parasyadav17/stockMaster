import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Warehouses from './pages/Warehouses';
import Locations from './pages/Locations';
import Contacts from './pages/Contacts';
import Operations from './pages/Operations';
import Movements from './pages/Movements';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Users from './pages/Users';
import Layout from './components/Layout';

const theme = createTheme({
    palette: {
        primary: {
            main: '#1976d2',
        },
        secondary: {
            main: '#dc004e',
        },
    },
});

function App() {
    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <AuthProvider>
                <Router>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route
                            path="/"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Dashboard />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/products"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Products />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/warehouses"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Warehouses />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/locations"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Locations />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/contacts"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Contacts />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/operations"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Operations />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/movements"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Movements />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/settings"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Settings />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/profile"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Profile />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route
                            path="/users"
                            element={
                                <PrivateRoute>
                                    <Layout>
                                        <Users />
                                    </Layout>
                                </PrivateRoute>
                            }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;

