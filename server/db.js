import 'dotenv/config'; // Load environment variables from .env file
import fs from 'node:fs'; // Import the file system module
import mysql from 'mysql2/promise'; // Import the MySQL2 library with promise support

// Create the database connection pool with the specified configuration
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: { ca: process.env.DB_CA ?? fs.readFileSync(new URL('./ca.pem', import.meta.url)) },
  timezone: 'Z',
  connectionLimit: 3,
});
