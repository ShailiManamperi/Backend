// db.js
import mysql from 'mysql2';
import dotenv from 'dotenv';
dotenv.config();

// Create MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost', // use localhost for Namecheap cPanel
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

// Test the connection once on startup
pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
  } else {
    console.log('✅ Database connected successfully!');
    connection.release();
  }
});

// Global pool error listener
pool.on('error', (err) => {
  console.error('⚠️ MySQL Pool Error:', err.message);
});

// Export pool as ES Module with promise support
export default pool.promise();
