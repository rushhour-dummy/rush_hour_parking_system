import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { HttpError } from './util.js';

export const COOKIE = 'parkspot_token';
const SECRET = process.env.JWT_SECRET || 'dev-only-change-me';

if (process.env.NODE_ENV === 'production' && SECRET.length < 32) {
  throw new Error('Set JWT_SECRET to a random string of 32+ characters before running in production.');
}

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript
  sameSite: 'lax', // not sent on cross-site POSTs
  secure: process.env.COOKIE_SECURE === 'true',
  path: '/',
});

const ROLE_LABEL = { customer: 'Customer', attendant: 'Attendant', admin: 'Admin' };

// Sign-ins end after this many minutes without user activity (IDLE_MINUTES in
// server/.env, default 15), "Remember me" or not. The cookie carries the time of
// the last activity (`la`); requests the page makes on its own, such as the
// 15-second refresh, send `X-Background: 1` and don't count as activity.
export const IDLE_MINUTES = Math.max(1, Number(process.env.IDLE_MINUTES) || 15);
export const IDLE_MESSAGE = `You were signed out after ${IDLE_MINUTES} minutes of inactivity. Sign in again to continue.`;
const IDLE_MS = IDLE_MINUTES * 60 * 1000;
const TOUCH_EVERY_MS = 60 * 1000; // re-issue the cookie at most once a minute
const nowSec = () => Math.floor(Date.now() / 1000);

function setCookie(res, payload) {
  const { iat: _iat, ...claims } = payload; // keep the original expiry (exp)
  const token = jwt.sign(claims, SECRET);
  const maxAge = claims.r ? Math.max(0, claims.exp * 1000 - Date.now()) : undefined;
  res.cookie(COOKIE, token, { ...cookieOptions(), ...(maxAge ? { maxAge } : {}) });
}

// What the browser is allowed to see about a user (never the password hash).
export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: ROLE_LABEL[row.role] ?? 'Customer',
    preferredName: row.preferred_name || '',
    usePreferredName: Boolean(row.use_preferred_name && row.preferred_name),
    // The name to show around the app: the preferred name when they chose it.
    displayName: row.use_preferred_name && row.preferred_name ? row.preferred_name : row.name,
    // Changes whenever the picture does, so browsers don't show an old one.
    avatarUrl: row.avatar_updated_at ? `/api/auth/avatar/${row.id}?v=${new Date(row.avatar_updated_at).getTime()}` : null,
  };
}

// `version` is the user's session_version: raising it ends every existing sign-in.
export function startSession(res, userId, remember, version = 0) {
  const now = nowSec();
  setCookie(res, { sub: String(userId), v: version, r: remember ? 1 : 0, la: now, exp: now + (remember ? 30 * 86400 : 12 * 3600) });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

// Reads the login cookie and loads the user fresh from the database, so a
// changed role or a deleted account takes effect immediately.
export async function loadUser(req, res, next) {
  req.user = null;
  req.idleSignedOut = false;
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  let payload;
  try {
    payload = jwt.verify(token, SECRET);
  } catch {
    return next(); // expired or tampered cookie: treat as signed out
  }
  const [rows] = await pool.execute('SELECT id, name, email, phone, role, preferred_name, use_preferred_name, avatar_updated_at, session_version FROM users WHERE id = ?', [
    Number(payload.sub),
  ]);
  const row = rows[0];
  // A deleted account, or a sign-in from before the last password reset, is signed out.
  if (!row || (payload.v ?? 0) !== row.session_version) return next();
  // No activity for IDLE_MINUTES: the sign-in is over.
  const lastActive = (payload.la ?? payload.iat ?? 0) * 1000;
  // The stale cookie stays until sign-out or the next sign-in, so later requests
  // can still say why (it no longer signs anyone in).
  if (Date.now() - lastActive > IDLE_MS) {
    req.idleSignedOut = true;
    return next();
  }
  req.user = row;
  req.session = payload;
  // Anything the person did (not the page's own refreshes) counts as activity.
  if (req.get('X-Background') !== '1' && Date.now() - lastActive > TOUCH_EVERY_MS) {
    setCookie(res, { ...payload, la: nowSec() });
  }
  next();
}

const signInFirst = (req) => new HttpError(401, req.idleSignedOut ? IDLE_MESSAGE : 'Sign in to do that.');

export function requireAuth(req, _res, next) {
  if (!req.user) throw signInFirst(req);
  next();
}

// Staff (admins and attendants) run the lot: spots, reservations, check-outs.
export function requireStaff(req, _res, next) {
  if (!req.user) throw signInFirst(req);
  if (req.user.role !== 'admin' && req.user.role !== 'attendant') throw new HttpError(403, 'Only staff can do that.');
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) throw signInFirst(req);
  if (req.user.role !== 'admin') throw new HttpError(403, 'Only administrators can do that.');
  next();
}
