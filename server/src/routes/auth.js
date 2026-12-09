import bcrypt from 'bcryptjs';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { endSession, IDLE_MESSAGE, IDLE_MINUTES, publicUser, requireAuth, startSession } from '../auth.js';
import { pool } from '../db.js';
import { accountChanges, HttpError, logAccountActivity, normalizePhone, text } from '../util.js';

const router = express.Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 12;
// Compared against when an email isn't found, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const attemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in a few minutes.' },
});

function checkPassword(password) {
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (password.length > 200) throw new HttpError(400, 'Password is too long.');
}

async function findUser(id) {
  const [rows] = await pool.execute('SELECT id, name, email, phone, role, preferred_name, use_preferred_name, avatar_updated_at FROM users WHERE id = ?', [id]);
  return rows[0];
}

// The signed-in user (or null), the inactivity limit, and whether this request
// found the sign-in ended by inactivity.
router.get('/me', (req, res) => {
  res.json({ user: publicUser(req.user), idleMinutes: IDLE_MINUTES, signedOut: req.idleSignedOut ? IDLE_MESSAGE : null });
});

// Keeps a sign-in alive while the person is using the page (mouse, keys,
// scrolling) without making other requests. loadUser does the refresh.
router.post('/ping', requireAuth, (_req, res) => {
  res.status(204).end();
});

router.post('/signup', attemptLimiter, async (req, res) => {
  const name = text(req.body?.name, 100);
  const email = text(req.body?.email, 255).toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!name) throw new HttpError(400, 'Enter your name.');
  if (!EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  checkPassword(password);

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  let id;
  try {
    // Sign-up always creates a regular account. Admins come from `npm run create-admin`.
    const [r] = await pool.execute(
      'INSERT INTO users (name, email, password_hash, role, last_login_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())',
      [name, email, hash, 'customer']
    );
    id = r.insertId;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with that email already exists.');
    throw err;
  }
  await logAccountActivity(pool, { byUserId: id, event: 'Account created', account: { name, email }, role: 'customer', note: 'signed up' });
  startSession(res, id, true);
  res.status(201).json({ user: publicUser(await findUser(id)) });
});

router.post('/login', attemptLimiter, async (req, res) => {
  const email = text(req.body?.email, 255).toLowerCase();
  const password = String(req.body?.password ?? '');
  const remember = req.body?.remember !== false;
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.');

  const [rows] = await pool.execute('SELECT id, password_hash, session_version FROM users WHERE email = ?', [email]);
  const row = rows[0];
  const ok = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, 'Email or password is incorrect.');

  await pool.execute('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [row.id]);
  startSession(res, row.id, remember, row.session_version);
  res.json({ user: publicUser(await findUser(row.id)) });
});

router.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

router.patch('/me', requireAuth, async (req, res) => {
  const name = text(req.body?.name, 100);
  const email = text(req.body?.email, 255).toLowerCase();
  const phone = normalizePhone(req.body?.phone);
  if (!name) throw new HttpError(400, 'Name is required.');
  if (!EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  // Preferred name is optional; it's only shown when they tick the box (and it isn't empty).
  const preferred = 'preferredName' in (req.body ?? {}) ? text(req.body.preferredName, 100) || null : req.user.preferred_name;
  const usePreferred = 'usePreferredName' in (req.body ?? {}) ? Boolean(req.body.usePreferredName) : Boolean(req.user.use_preferred_name);
  if (usePreferred && !preferred) throw new HttpError(400, 'Enter a preferred name, or untick “Show my preferred name”.');
  try {
    await pool.execute('UPDATE users SET name = ?, email = ?, phone = ?, preferred_name = ?, use_preferred_name = ? WHERE id = ?', [
      name,
      email,
      phone,
      preferred,
      usePreferred ? 1 : 0,
      req.user.id,
    ]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Another account already uses that email.');
    throw err;
  }
  const changes = accountChanges(req.user, { name, email, phone, preferred_name: preferred, use_preferred_name: usePreferred });
  if (Object.keys(changes).length) {
    await logAccountActivity(pool, { byUserId: req.user.id, event: 'Account updated', account: { name, email }, role: req.user.role, changes });
  }
  res.json({ user: publicUser(await findUser(req.user.id)) });
});

router.post('/password', requireAuth, attemptLimiter, async (req, res) => {
  const current = String(req.body?.current ?? '');
  const next = String(req.body?.next ?? '');
  if (!current) throw new HttpError(400, 'Enter your current password.');
  checkPassword(next);
  const [[row]] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(current, row.password_hash))) throw new HttpError(400, 'Current password is incorrect.');
  // A new password signs you out everywhere else; this browser gets a fresh sign-in.
  await pool.execute('UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?', [
    await bcrypt.hash(next, BCRYPT_ROUNDS),
    req.user.id,
  ]);
  await logAccountActivity(pool, { byUserId: req.user.id, event: 'Account password changed', account: req.user, role: req.user.role });
  const remember = req.session ? req.session.exp - req.session.iat > 24 * 60 * 60 : true;
  startSession(res, req.user.id, remember, req.user.session_version + 1);
  res.status(204).end();
});

// ---- Profile picture ----------------------------------------------------------
// The browser crops and shrinks the photo to 256 x 256 before sending it as a
// data URL, so it's small enough to keep in the database (the host's disk isn't
// kept between deploys).
const AVATAR_MAX_BYTES = 300 * 1024;
const AVATAR_TYPES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

router.put('/me/avatar', requireAuth, async (req, res) => {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.image ?? ''));
  if (!match) throw new HttpError(400, 'Choose a JPEG, PNG or WebP picture.');
  const [, type, data] = match;
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.length || bytes.length > AVATAR_MAX_BYTES) throw new HttpError(400, 'That picture is too large. Try a smaller one.');
  if (!AVATAR_TYPES[type](bytes)) throw new HttpError(400, 'That file isn’t a valid picture.');
  await pool.execute('UPDATE users SET avatar = ?, avatar_type = ?, avatar_updated_at = UTC_TIMESTAMP() WHERE id = ?', [bytes, type, req.user.id]);
  await logAccountActivity(pool, { byUserId: req.user.id, event: 'Account photo changed', account: req.user, role: req.user.role });
  res.json({ user: publicUser(await findUser(req.user.id)) });
});

router.delete('/me/avatar', requireAuth, async (req, res) => {
  await pool.execute('UPDATE users SET avatar = NULL, avatar_type = NULL, avatar_updated_at = NULL WHERE id = ?', [req.user.id]);
  await logAccountActivity(pool, { byUserId: req.user.id, event: 'Account photo removed', account: req.user, role: req.user.role });
  res.json({ user: publicUser(await findUser(req.user.id)) });
});

// A user's picture: visible to that user and to staff.
router.get('/avatar/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const staff = req.user.role === 'admin' || req.user.role === 'attendant';
  if (id !== req.user.id && !staff) throw new HttpError(403, 'You can only see your own picture.');
  const [[row]] = await pool.execute('SELECT avatar, avatar_type FROM users WHERE id = ?', [id]);
  if (!row?.avatar) throw new HttpError(404, 'No picture.');
  res.set({ 'Content-Type': row.avatar_type, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  res.send(row.avatar);
});

// Reset a forgotten password with the lot's reset code: { email, code, password }.
// The code is RESET_CODE in server/.env (default reset123). It's one code for
// everyone, so anyone who knows it can reset any account: a stand-in until
// reset links are sent by email. Signs the account out everywhere.
const RESET_CODE = String(process.env.RESET_CODE ?? 'reset123');
router.post('/reset', attemptLimiter, async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const code = String(req.body?.code ?? '').trim();
  const password = String(req.body?.password ?? '');
  if (!email) throw new HttpError(400, 'Enter your email.');
  if (!code) throw new HttpError(400, 'Enter the reset code.');
  checkPassword(password);
  const [[row]] = await pool.execute('SELECT id, name, email, role FROM users WHERE email = ?', [email]);
  // Same answer for a wrong code and an unknown email, so it doesn't reveal who has an account.
  if (!RESET_CODE || code !== RESET_CODE || !row) throw new HttpError(400, 'That email and reset code don’t match.');
  await pool.execute('UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?', [
    await bcrypt.hash(password, BCRYPT_ROUNDS),
    row.id,
  ]);
  await logAccountActivity(pool, { byUserId: row.id, event: 'Account password reset', account: row, role: row.role, note: 'with the reset code' });
  res.status(204).end();
});

export default router;
