// Creates an administrator, or promotes an existing user and resets their password.
//
//   npm run create-admin -- admin@example.com "a-strong-password" "Full Name"
import 'dotenv/config'; // Load environment variables from .env file
import bcrypt from 'bcryptjs'; // Import the bcrypt library for password hashing
import { pool } from '../src/db.js'; // Import the database connection pool

const [emailArg, password, name = 'Admin'] = process.argv.slice(2); // Extract command-line arguments
if (!emailArg || !password) { // Check if required arguments are missing
  console.error('Usage: npm run create-admin -- <email> <password> [name]');
  process.exit(1);
}
if (password.length < 8) { // Check if the password is too short
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

const email = emailArg.trim().toLowerCase(); // Normalize the email address
const hash = await bcrypt.hash(password, 12); // Hash the password with bcrypt
await pool.execute( // Execute the SQL query to insert or update the admin user
  `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')
   ON DUPLICATE KEY UPDATE role = 'admin', password_hash = VALUES(password_hash)`,
  [name, email, hash]
);
console.log(`✓ ${email} is an admin`); // Log a success message
await pool.end(); // Close the database connection pool
