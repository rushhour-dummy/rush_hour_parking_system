// Tests the database connection from server/.env and says what to fix.
//
//   npm run db:check
import 'dotenv/config'; // Load environment variables from .env file
import mysql from 'mysql2/promise'; // Import the MySQL client for promise-based queries

let db; // Variable to hold the database module
try {
  // Attempt to import the database module from server/src/db.js
  db = await import('../src/db.js');
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exit(1);
}

// Extract the connection hint, database configuration, and describeDb function from the imported db module.
const { connectionHint, dbConfig, describeDb } = db;

// Log the database connection attempt.
console.log(`Connecting to ${describeDb()} …`);
let conn;
try {
  // Attempt to create a connection to the MySQL server without specifying a database.
  conn = await mysql.createConnection({ ...dbConfig, database: undefined });
  const [[{ version }]] = await conn.query('SELECT VERSION() AS version');
  const [[cipher]] = await conn.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
  console.log(`✓ Connected. Server version ${version}`);
  console.log(cipher?.Value ? `✓ Connection is encrypted (${cipher.Value})` : '! Connection is NOT encrypted');

  const [dbs] = await conn.query('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?', [dbConfig.database]);
  // Check if the database exists.
  // If the database does not exist, log a message and prompt the user to run the setup script.
  if (!dbs.length) {
    console.log(`• Database "${dbConfig.database}" doesn't exist yet. Run: npm run db:setup`);
  } else { 
    // If the database exists, check if the required tables are set up.
    const [tables] = await conn.query(
      "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('floors','spots','users','parking_sessions')",
      [dbConfig.database]
    );
    // Check if all required tables are present.
    // If not all required tables are present, log a message and prompt the user to run the setup script.
    if (tables.length < 4) {
      console.log(`• Database "${dbConfig.database}" exists but RushHourParkingSystem's tables aren't set up. Run: npm run db:setup`);
    } else {
      // If all required tables are present, log a message indicating the database is ready.
      const [[{ spots }]] = await conn.query(`SELECT COUNT(*) AS spots FROM \`${dbConfig.database}\`.spots`);
      const [[{ users }]] = await conn.query(`SELECT COUNT(*) AS users FROM \`${dbConfig.database}\`.users`);
      console.log(`✓ RushHourParkingSystem tables found: ${spots} spots, ${users} accounts. Run npm run db:setup after updates.`);
    }
  }
} catch (err) {
  console.error(`✗ Connection failed: ${err.message}`);
  const hint = connectionHint(err); // Get a connection hint for the error
  // Check if there is a connection hint and log it if available.
  // Log the connection hint if it exists.
  if (hint) console.error(`  → ${hint}`);
  process.exitCode = 1; // Set the exit code to 1 to indicate failure
} finally {
  await conn?.end().catch(() => {});
}
