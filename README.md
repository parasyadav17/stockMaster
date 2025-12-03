# StockMaster - Inventory Management System

A comprehensive, scalable Inventory Management System built with Node.js, Express, MySQL, and React.

## Features

### Core Functionality
- **User Authentication**: Sign up, login, and OTP-based password reset
- **Dashboard**: Real-time KPIs with dynamic filters (operation type, status, warehouse, location, category)
  - Total Products in Stock
  - Low Stock / Out of Stock Items
  - Pending Receipts, Deliveries, and Transfers
  - Late operations indicator
  - Recent operations overview
- **Product Management**: 
  - Create, update, and track products with categories
  - Stock availability per location
  - Reordering rules and alerts
  - Low stock and out of stock indicators
- **Warehouse & Location Management**: Multi-warehouse support with location tracking
- **Operations** (Full CRUD with workflow):
  - **Receipts** (Incoming Stock): Draft → Ready → Done
  - **Delivery Orders** (Outgoing Stock): Draft → Waiting → Ready → Done
  - **Internal Transfers**: Move stock between locations
  - **Inventory Adjustments**: Fix stock discrepancies
  - Kanban and List views
  - Search and filter capabilities
  - Print functionality for receipts and delivery orders
- **Stock Tracking**: Location-based inventory with real-time updates
- **Move History**: 
  - Complete audit trail of all stock movements
  - Search by reference, product, date range
  - Kanban view by movement type
  - Color coding (Green for IN, Red for OUT)
- **Contacts**: Manage suppliers, customers, and vendors
- **User Profile**: View and edit user profile information

## Database Design

The database is designed with:
- **Scalability**: Proper indexing, connection pooling, and optimized queries
- **Flexibility**: Normalized schema with extensible structure
- **Maintainability**: Clear relationships, stored procedures, and audit trails
- **Industry-Ready**: Follows best practices for inventory management systems

### Key Database Features:
- Multi-warehouse and location support
- Stock inventory with reserved quantities
- Automatic reference number generation
- Complete audit trail (stock_movements table)
- Stored procedures for critical operations
- Full-text search capabilities

## Tech Stack

### Backend
- Node.js & Express.js
- MySQL 8.0+
- JWT Authentication
- bcryptjs for password hashing
- Nodemailer for OTP emails

### Frontend
- React 18 with React Router
- Material-UI (MUI) for modern, responsive UI components
- Axios for API communication
- Context API for state management
- Full-featured dashboard with real-time KPIs
- Kanban and List views for operations
- Advanced filtering and search capabilities
- Print functionality for receipts and delivery orders

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd stockMaster1
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database credentials and other settings.

4. **Initialize the database**
   ```bash
   npm run init-db
   ```
   This will:
   - Create the database
   - Run schema.sql to create all tables
   - Create stored procedures
   - Load seed data

5. **Start the server**
   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

6. **Start the frontend** (in a new terminal)
   ```bash
   cd frontend
   npm install
   npm start
   ```
   The frontend will run on `http://localhost:3000`

7. **Access the Application**
   - Frontend: `http://localhost:3000`
   - API Base URL: `http://localhost:5000/api`
   - Health Check: `http://localhost:5000/api/health`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/forgot-password` - Request password reset OTP
- `POST /api/auth/reset-password` - Reset password with OTP
- `GET /api/auth/me` - Get current user profile

### Dashboard
- `GET /api/dashboard/kpis` - Get dashboard KPIs
- `GET /api/dashboard/recent-operations` - Get recent operations

### Products
- `GET /api/products` - Get all products (with filters)
- `GET /api/products/:id` - Get single product with stock details
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `GET /api/products/categories/list` - Get product categories

### Warehouses
- `GET /api/warehouses` - Get all warehouses
- `GET /api/warehouses/:id` - Get warehouse with locations
- `POST /api/warehouses` - Create warehouse
- `PUT /api/warehouses/:id` - Update warehouse

### Locations
- `GET /api/locations` - Get all locations
- `GET /api/locations/:id` - Get single location
- `POST /api/locations` - Create location
- `PUT /api/locations/:id` - Update location

### Contacts
- `GET /api/contacts` - Get all contacts
- `GET /api/contacts/:id` - Get single contact
- `POST /api/contacts` - Create contact
- `PUT /api/contacts/:id` - Update contact

### Operations
- `GET /api/operations` - Get all operations (with filters)
- `GET /api/operations/:id` - Get operation with items
- `POST /api/operations` - Create operation
- `PUT /api/operations/:id` - Update operation
- `POST /api/operations/:id/validate` - Validate operation (move to ready)
- `POST /api/operations/:id/complete` - Complete operation (update stock)
- `POST /api/operations/:id/cancel` - Cancel operation

### Movements
- `GET /api/movements` - Get move history (with filters)
- `GET /api/movements/statistics` - Get movement statistics

### Settings
- `GET /api/settings` - Get all settings (admin/manager only)
- `GET /api/settings/:key` - Get single setting
- `PUT /api/settings/:key` - Update setting (admin/manager only)

## Database Schema Overview

### Core Tables
- `users` - User accounts and authentication
- `warehouses` - Warehouse information
- `locations` - Location details within warehouses
- `products` - Product catalog
- `product_categories` - Product categorization
- `contacts` - Suppliers, customers, vendors
- `stock_inventory` - Current stock levels by location
- `operations` - Receipts, deliveries, transfers, adjustments
- `operation_items` - Items in each operation
- `stock_movements` - Complete audit trail of all movements
- `reference_sequences` - Auto-increment reference numbers
- `otp_verifications` - OTP codes for password reset
- `system_settings` - Application settings
- `audit_logs` - System audit trail

## Workflow

### Receipt Flow
1. Create receipt operation (status: draft)
2. Add products and quantities
3. Validate operation (status: ready)
4. Complete operation (status: done) → Stock increases automatically

### Delivery Flow
1. Create delivery operation (status: draft)
2. Add products and quantities
3. System checks stock availability
4. Validate operation (status: ready)
5. Complete operation (status: done) → Stock decreases automatically

### Transfer Flow
1. Create transfer operation (status: draft)
2. Select from/to locations
3. Add products and quantities
4. Validate operation (status: ready)
5. Complete operation (status: done) → Stock moves between locations

## Reference Number Format

References are auto-generated in the format: `{WAREHOUSE_CODE}/{OPERATION_TYPE}/{SEQUENCE}`

Examples:
- `WH/IN/0001` - Warehouse WH, Receipt, Sequence 1
- `WH/OUT/0001` - Warehouse WH, Delivery, Sequence 1
- `WH/TRF/0001` - Warehouse WH, Transfer, Sequence 1
- `WH/ADJ/0001` - Warehouse WH, Adjustment, Sequence 1

## Security

- Passwords are hashed using bcrypt
- JWT tokens for authentication
- Role-based access control (admin, manager, staff)
- SQL injection protection via parameterized queries
- Input validation using express-validator

## Development

### Project Structure
```
stockMaster/
├── config/
│   └── database.js          # Database configuration
├── database/
│   ├── schema.sql           # Database schema
│   ├── seed_data.sql        # Sample data
│   └── stored_procedures.sql # Stored procedures
├── middleware/
│   └── auth.js              # Authentication middleware
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── dashboard.js         # Dashboard routes
│   ├── products.js          # Product routes
│   ├── warehouses.js        # Warehouse routes
│   ├── locations.js         # Location routes
│   ├── contacts.js          # Contact routes
│   ├── operations.js        # Operation routes
│   ├── movements.js         # Movement history routes
│   └── settings.js          # Settings routes
├── services/
│   ├── otpService.js        # OTP generation/verification
│   └── emailService.js      # Email sending
├── scripts/
│   └── init-database.js     # Database initialization script
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.js           # Main layout with sidebar
│   │   │   ├── PrivateRoute.js     # Protected routes
│   │   │   └── PrintOperation.js   # Print component
│   │   ├── contexts/
│   │   │   └── AuthContext.js      # Authentication context
│   │   ├── pages/
│   │   │   ├── LoginPage.js        # Login/Signup page
│   │   │   ├── Dashboard.js        # Dashboard with KPIs
│   │   │   ├── Products.js         # Product management
│   │   │   ├── Operations.js       # Operations (Receipts, Deliveries, etc.)
│   │   │   ├── Movements.js        # Move history
│   │   │   ├── Warehouses.js       # Warehouse management
│   │   │   ├── Locations.js        # Location management
│   │   │   ├── Contacts.js         # Contact management
│   │   │   ├── Settings.js         # Settings page
│   │   │   └── Profile.js           # User profile
│   │   ├── services/
│   │   │   └── api.js              # API service
│   │   ├── App.js                 # Main app component
│   │   └── index.js               # Entry point
│   └── package.json
├── server.js                # Express server
├── package.json
└── README.md
```

## Production Considerations

1. **Environment Variables**: Never commit `.env` file
2. **Password Security**: Change default admin password
3. **Database**: Use strong database passwords
4. **JWT Secret**: Use a strong, random JWT secret
5. **HTTPS**: Use HTTPS in production
6. **Rate Limiting**: Implement rate limiting for API
7. **Backup**: Set up regular database backups
8. **Monitoring**: Implement logging and monitoring
9. **Email Configuration**: Configure proper SMTP settings

## License

ISC

## Support :

For issues and questions, please create an issue in the repository.

