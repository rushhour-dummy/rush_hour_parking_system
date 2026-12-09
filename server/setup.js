import { pool } from './db.js'; // Import the database connection pool

// Create the spots table if it doesn't exist
await pool.query(`
  CREATE TABLE IF NOT EXISTS spots (
    id VARCHAR(8) PRIMARY KEY,
    level VARCHAR(4) NOT NULL,
    status ENUM('free','occupied','reserved') NOT NULL DEFAULT 'free',
    plate VARCHAR(16) NULL
  )`);

// Create the activity_log table if it doesn't exist
await pool.query(`
  CREATE TABLE IF NOT EXISTS activity_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    plate VARCHAR(16) NULL,
    spot_id VARCHAR(8) NOT NULL,
    event VARCHAR(32) NOT NULL,
    amount VARCHAR(16) NULL
  )`);

// Insert initial spot data into the spots table
const rows = [];
['L1', 'L2', 'L3'].forEach((level, li) => {
  for (let i = 1; i <= 24; i++) {
    const n = (i * 7 + li * 5) % 10;
    rows.push([`${level}-${String(i).padStart(2, '0')}`, level, n < 4 ? 'occupied' : n < 6 ? 'reserved' : 'free']);
  }
});

// Execute the insert query to populate the spots table
await pool.query('INSERT IGNORE INTO spots (id, level, status) VALUES ?', [rows]);

// Log the number of spots inserted and close the database connection
console.log('Database ready:', rows.length, 'spots');
await pool.end(); // Close the database connection
