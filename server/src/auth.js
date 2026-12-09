import jwt from 'jsonwebtoken'; // JSON Web Token library for authentication
import { pool } from './db.js'; // Database connection pool
import { HttpError } from './util.js'; // Custom HTTP error class

export const COOKIE = 'parkspot_token'; // Name of the cookie used for authentication
const SECRET = process.env.JWT_SECRET || 'dev-only-change-me'; // Secret key for signing JWT tokens

// Check if the JWT secret is sufficiently long in production.
// If the secret is too short, throw an error to prevent insecure production use.
if (process.env.NODE_ENV === 'production' && SECRET.length < 32) {
  throw new Error('Set JWT_SECRET to a random string of 32+ characters before running in production.');
}

// Options for the authentication cookie.
const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript
  sameSite: 'lax', // not sent on cross-site POSTs
  secure: process.env.COOKIE_SECURE === 'true',
  path: '/',
});

// Mapping of user roles to their display labels.
const ROLE_LABEL = { customer: 'Customer', attendant: 'Attendant', admin: 'Admin' };

// What the browser is allowed to see about a user (never the password hash).
export function publicUser(row) {
  // Check if the row exists before returning the public user object.
  // If the row does not exist, return null.
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: ROLE_LABEL[row.role] ?? 'Customer',
  };
}

/**
 * @description
 * Starts a new session for the user by setting the authentication cookie.
 * `version` is the user's session_version: raising it ends every existing sign-in.
 *
 * @param {import('express').Response} res - The Express response object.
 * @param {number} userId - The ID of the user starting the session.
 * @param {boolean} remember - Whether to remember the session for a longer period.
 * @param {number} version - The session version to include in the JWT token.
 */
export function startSession(res, userId, remember, version = 0) {
  const token = jwt.sign({ sub: String(userId), v: version }, SECRET, { expiresIn: remember ? '30d' : '12h' });
  res.cookie(COOKIE, token, { ...cookieOptions(), ...(remember ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}) });
}

/**
 * @description
 * Ends the current session by clearing the authentication cookie.
 *
 * @param {import('express').Response} res - The Express response object.
 */
export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

/**
 * @description
 * Loads the user from the database based on the authentication cookie.
 * 
 * Note:
 * Reads the login cookie and loads the user fresh from the database, so a
 * changed role or a deleted account takes effect immediately.
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} _res - The Express response object (unused).
 * @param {Function} next - The next middleware function.
 */export async function loadUser(req, _res, next) {
  req.user = null;
  const token = req.cookies?.[COOKIE];
  // Check if the authentication cookie exists
  // If the cookie does not exist, proceed without loading a user
  if (!token) return next();
  let payload; // The decoded JWT payload
  try {
    // Attempt to verify the JWT token
    payload = jwt.verify(token, SECRET);
  } catch {
    return next(); // expired or tampered cookie: treat as signed out
  }
  const [rows] = await pool.execute('SELECT id, name, email, phone, role, session_version FROM users WHERE id = ?', [
    Number(payload.sub),
  ]);
  const row = rows[0];
  // A deleted account, or a sign-in from before the last password reset, is signed out.
  if (row && (payload.v ?? 0) === row.session_version) {
    req.user = row;
    req.session = payload;
  }
  next();
}

/**
 * @description
 * Middleware to require authentication.
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} _res - The Express response object (unused).
 * @param {Function} next - The next middleware function.
 */
export function requireAuth(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Sign in to do that.');
  next();
}

/**
 * @description
 * Middleware to require staff authentication.
 * 
 * Staff (admins and attendants) run the lot: spots, reservations, check-outs.
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} _res - The Express response object (unused).
 * @param {Function} next - The next middleware function.
 */
export function requireStaff(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Sign in to do that.');
  if (req.user.role !== 'admin' && req.user.role !== 'attendant') throw new HttpError(403, 'Only staff can do that.');
  next();
}

/**
 * @description
 * Middleware to require admin authentication.
 *
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} _res - The Express response object (unused).
 * @param {Function} next - The next middleware function.
 */
export function requireAdmin(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Sign in to do that.');
  if (req.user.role !== 'admin') throw new HttpError(403, 'Only administrators can do that.');
  next();
}
