import 'dotenv/config'; // Load environment variables from .env file
import cookieParser from 'cookie-parser'; // Parse cookies in incoming requests
import express from 'express'; // Express web framework for Node.js
import fs from 'node:fs'; // File system module for Node.js
import path from 'node:path'; // Path module for Node.js
import { fileURLToPath } from 'node:url'; // URL module for Node.js
import { loadUser } from './auth.js'; // Load user information from the database
import { connectionHint, describeDb, pool } from './db.js'; // Database connection and utility functions
import { expireNoShows } from './expiry.js'; // Handle no-show expirations
import adminRoutes from './routes/admin.js'; // Admin routes
import authRoutes from './routes/auth.js'; // Authentication routes
import meRoutes from './routes/me.js'; // User-specific routes
import spotRoutes from './routes/spots.js'; // Spot-related routes

const app = express(); // Create an Express application instance

app.disable('x-powered-by'); // Disable the X-Powered-By header in responses
// Check if the server is behind a proxy and set the trust proxy option accordingly.
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

// Allow larger request bodies for profile picture uploads.
const smallJson = express.json({ limit: '20kb' });
const avatarJson = express.json({ limit: '450kb' });

app.use((req, res, next) =>
  (req.path === '/api/auth/me/avatar' ? avatarJson : smallJson)(req, res, next)
);
app.use(cookieParser()); // Parse cookies in incoming requests


app.get('/api/health', (_req, res) => res.json({ ok: true })); // Health check endpoint
app.use('/api', loadUser); // Load user information for all API routes
app.use('/api/auth', authRoutes); // Authentication routes
app.use('/api/admin', adminRoutes); // Admin routes
app.use('/api/me', meRoutes); // User-specific routes
app.use('/api', spotRoutes); // Spot-related routes
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' })); // 404 handler for API routes

// Serve the built React app when available.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');

// Check if the built React app exists and serve it if available.
// Serve the built React app for all non-API routes.
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (_req, res) => // Serve index.html for all non-API routes
    res.sendFile(path.join(dist, 'index.html'))
  );
}

/**
 * Error handling middleware for the Express application.
 * Handles database connection errors and other server errors.
 * Returns appropriate JSON error responses based on the error type.
 * 
 * 'ECONNREFUSED' - Connection refused by the database server.
 * 'ENOTFOUND' - Host not found.
 * 'ETIMEDOUT' - Connection timed out.
 * 'ECONNRESET' - Connection reset by peer.
 * 'HANDSHAKE_SSL_ERROR' - SSL handshake error.
 * 'ER_ACCESS_DENIED_ERROR' - Access denied to the database.
 * 'ER_BAD_DB_ERROR' - Database does not exist.
 * 'ER_NO_SUCH_TABLE' - Table does not exist.
 */
const DB_DOWN = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ECONNRESET',
  'HANDSHAKE_SSL_ERROR',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
]);

// Error handling middleware for the Express application.
// Handles database connection errors and other server errors.
// Returns appropriate JSON error responses based on the error type.
app.use((err, _req, res, _next) => {
  if (DB_DOWN.has(err.code)) {
    console.error(`Database error (${err.code}): ${err.message}`);

    const notSetUp =
      err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_DB_ERROR';

    return res.status(503).json({
      error: notSetUp
        ? "The database isn't set up yet. Run `npm run db:setup` on the server."
        : 'The database is not reachable. Check server/.env and run `npm run db:check`.',
    });
  }
if (err.type === 'entity.too.large') {
  return res.status(413).json({
    error: 'That upload is too large. Try a smaller picture.'
  });
}

if (err.type === 'entity.parse.failed') {
  return res.status(400).json({
    error: 'The request was not valid JSON.'
  });
}
  const status = err.status || err.statusCode || 500;
  // Check if the error is a server-side error and log it.
  // This helps in debugging and monitoring server-side issues.
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server.' : err.message,
  });
});

// Export the app for Vercel serverless functions.
export default app;

// Local development only: start the HTTP server and background checks.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 3001);

  app.listen(port, () =>
    console.log(`RushHourParkingSystem API listening on http://localhost:${port}`)
  );

  // Check if the database is set up and reachable.
  // This helps in providing early feedback about database issues during development.
  // It checks for the existence of all required tables in the database.
  // If any tables are missing, it provides a clear error message and instructions to set up the database.
  pool
    .query(
      "SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('floors','spots','users','parking_sessions','lot_settings')"
    )
    .then(([rows]) => {
      if (rows[0].n >= 5) {
        return console.log(`✓ Database: ${describeDb()}`);
      }

      console.error(
        `✗ Connected to ${describeDb()}, but RushHourParkingSystem's tables aren't set up in that database.`
      );
      console.error(
        '  → Stop the server, run `npm run db:setup` in the server folder, then start the server again.'
      );
    })
    .catch((err) => {
      console.error(`✗ Database not reachable (${describeDb()}): ${err.message}`);

      const hint = connectionHint(err);
      if (hint) console.error(`  → ${hint}`);
    });

  let lastNoShowError = ''; // Stores the last error message from the no-show check to avoid duplicate logging.

  /**
   * @description
   * Checks for no-shows in parking sessions.
   * Logs errors and provides connection hints if the check fails.
   * 
   * @returns {Promise<void>} A promise that resolves when the no-show check is completed.
   */
  const checkNoShows = () =>
    expireNoShows()
      .then(() => {
        if (lastNoShowError) console.log('✓ No-show check is working again.');
        lastNoShowError = '';
      })
      .catch((err) => {
        if (err.message === lastNoShowError) return;

        lastNoShowError = err.message;
        console.error(`No-show check failed: ${err.message}`);

        const hint = connectionHint(err);
        if (hint) console.error(`  → ${hint}`);
      });

  checkNoShows();
  setInterval(checkNoShows, 30 * 1000); // Runs the no-show check every 30 seconds.
}
