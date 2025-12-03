# StockMaster Setup Guide

## Quick Start

### 1. Prerequisites
- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### 2. Backend Setup

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your MySQL credentials:
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_password
# DB_NAME=stockmaster

# Initialize database (creates schema, procedures, and seed data)
npm run init-db

# Start backend server
npm start
# or for development with auto-reload
npm run dev
```

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The frontend will run on `http://localhost:3000` and proxy API requests to `http://localhost:5000`.

### 4. Default Login Credentials

After running `npm run init-db`, you can login with:
- **Login ID:** `admin`
- **Password:** `admin123` (change this in production!)

Other test users:
- **Manager:** `manager1` / `admin123`
- **Staff:** `staff1` / `admin123`

## Database Structure

The database includes:
- **10 core tables** for inventory management
- **Stored procedures** for critical operations
- **Indexes** for optimal performance
- **Audit trails** for all stock movements
- **Reference sequences** for auto-generated document numbers

## API Testing

You can test the API using:
- Postman
- curl
- The React frontend

Example API call:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login_id":"admin","password":"admin123"}'
```

## Troubleshooting

### Database Connection Issues
- Ensure MySQL is running
- Check credentials in `.env`
- Verify database user has proper permissions

### Port Already in Use
- Change `PORT` in `.env` for backend
- Change port in `frontend/package.json` scripts for frontend

### Module Not Found
- Run `npm install` in both root and frontend directories
- Delete `node_modules` and reinstall if issues persist

## Next Steps

1. **Configure Email** - Update email settings in `.env` for OTP functionality
2. **Change Default Password** - Update admin password immediately
3. **Add Products** - Start adding your products and warehouses
4. **Customize** - Modify settings and configurations as needed

## Production Deployment

Before deploying to production:
1. Change all default passwords
2. Use strong JWT secret
3. Configure proper SMTP for emails
4. Enable HTTPS
5. Set up database backups
6. Configure environment variables properly
7. Use process manager (PM2) for Node.js
8. Set up proper logging and monitoring

