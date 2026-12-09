import express from 'express'; // Import the Express framework
import cors from 'cors'; // Import the CORS middleware
import { pool } from './db.js'; // Import the database connection pool

const app = express(); // Create an Express application instance
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true })); // Enable CORS with specified origins
app.use(express.json()); // Parse incoming JSON requests

/**
 * Helper function to log events to the activity_log table
 * 
 * @param {import('mysql2/promise').PoolConnection} conn - The database connection.
 * @param {string} plate - The license plate of the vehicle.
 * @param {string} spot - The spot ID.
 * @param {string} event - The event type (e.g., 'Check in', 'Check out', 'Reserved').
 * @returns {Promise<void>} A promise that resolves when the event is logged.
 */
const logEvent = (conn, plate, spot, event) =>
  conn.query('INSERT INTO activity_log (plate, spot_id, event) VALUES (?, ?, ?)', [plate, spot, event]);

// Route to get all spots with their status
app.get('/api/spots', async (_req, res) => {
  const [rows] = await pool.query('SELECT id, status FROM spots ORDER BY id');
  res.json(rows);
});

// Route to get the latest activity log entries
app.get('/api/log', async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT created_at, plate, spot_id AS spot, event, amount FROM activity_log ORDER BY id DESC LIMIT 8'
  );
  res.json(rows);
});

// Reserve (status: reserved) or release (status: free)
app.post('/api/spots/:id/status', async (req, res) => {
  const { status } = req.body; // Extract the status from the request body
  // Validate the status
  // Ensure the status is either 'free' or 'reserved' before proceeding
  if (!['free', 'reserved'].includes(status)) return res.status(400).json({ error: 'Bad status' });

  // Fetch the current spot status and plate from the database
  const [[spot]] = await pool.query('SELECT status, plate FROM spots WHERE id = ?', [req.params.id]);
  // Check if the spot exists
  if (!spot) return res.status(404).json({ error: 'No such spot' });
  // Check if the spot is already reserved or free before proceeding
  if (status === 'reserved' && spot.status !== 'free') return res.status(409).json({ error: 'Spot is not free' });
  if (status === 'free' && spot.status === 'free') return res.status(409).json({ error: 'Spot is already free' });

  // Update the spot status and log the event
  await pool.query('UPDATE spots SET status = ?, plate = NULL WHERE id = ?', [status, req.params.id]);
  // Log the event to the activity_log table
  await logEvent(pool, spot.plate, req.params.id, status === 'reserved' ? 'Reserved' : 'Check out');
  res.json({ ok: true });
});

// Check a plate into the first free spot on a level
app.post('/api/checkin', async (req, res) => {
  const { level, plate } = req.body; // Extract the level and plate from the request body
  // Validate the level and plate
  // Ensure both level and plate are provided before proceeding
  if (!level || !plate) return res.status(400).json({ error: 'level and plate required' });

  // Get a connection from the pool and start a transaction
  const conn = await pool.getConnection();
  try {
    // Attempt to find a free spot on the specified level
    await conn.beginTransaction();
    // Lock the row for update to prevent race conditions
    const [rows] = await conn.query(
      "SELECT id FROM spots WHERE level = ? AND status = 'free' ORDER BY id LIMIT 1 FOR UPDATE",
      [level]
    );
    // Check if any free spots were found
    // If no free spots were found, rollback the transaction and return an error
    if (!rows.length) {
      await conn.rollback();
      return res.status(409).json({ error: 'No free spots on this level' });
    }
    // Otherwise, proceed to update the spot status and log the event
    const { id } = rows[0];
    await conn.query("UPDATE spots SET status = 'occupied', plate = ? WHERE id = ?", [plate, id]);
    await logEvent(conn, plate, id, 'Check in'); // Log the check-in event to the activity_log table
    await conn.commit(); // Commit the transaction after successful updates
    res.json({ id }); // Return the ID of the spot where the plate was checked in
  } catch (err) {
    await conn.rollback(); // Rollback the transaction in case of an error
    console.error(err); // Log the error to the console
    res.status(500).json({ error: 'Server error' }); // Return a server error response
  } finally {
    conn.release(); // Release the connection back to the pool
  }
});

export default app; // Export the Express application as the default export
