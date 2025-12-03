const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

// Create connection pool for better performance
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'stockmaster',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// Promisify for async/await
const promisePool = pool.promise();

// Test connection
pool.getConnection((err, connection) => {
    if (err) {
        console.error('Error connecting to database:', err);
        return;
    }
    console.log('Connected to MySQL database');
    connection.release();
});

module.exports = {
    pool,
    promisePool,
    query: async (sql, params = []) => {
        try {
            const [rows, fields] = await promisePool.execute(sql, params);
            return [rows];
        } catch (error) {
            console.error('Database query error:', error);
            console.error('SQL:', sql);
            console.error('Params:', params);
            throw error;
        }
    },
    getConnection: (callback) => pool.getConnection(callback)
};

