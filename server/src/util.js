/**
 * Utility functions for the Rush Hour Parking System server.
 * Includes helpers for HTTP errors, reservation rules, time checks, and vehicle management.
 * Provides functions for normalizing phone numbers and license plates, checking arrival times, and calculating parking fees.
 */

/**
 * Custom HTTP error class for the server.
 * Represents an HTTP error with a status code and message.
 * Extends the built-in Error class.
 * 
 * @property {number} status - HTTP status code.
 * @property {string} message - Error message.
 */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Reservation rules (override in server/.env if needed).
export const NO_SHOW_GRACE_MINUTES = Number(process.env.NO_SHOW_GRACE_MINUTES || 15);
export const RESERVE_MAX_HOURS_AHEAD = Number(process.env.RESERVE_MAX_HOURS_AHEAD || 1); // how far ahead a spot can be reserved
export const RESERVE_MAX_HOURS = Number(process.env.RESERVE_MAX_HOURS || 12);
export const MAX_CARS_PER_USER = 10;

/**
 * Trims and truncates a text value to a maximum length.
 * 
 * @param {any} value - The input value to be normalized.
 * @param {number} max - The maximum allowed length of the text.
 * @returns {string} The normalized and truncated text.
 */
export function text(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

// User role checks.
/**
 * @description
 * Checks if the user is an admin.
 * @param {any} user - The user object to check.
 * @returns {boolean} True if the user is an admin, false otherwise.
 */
export const isAdminUser = (user) => user?.role === 'admin';
 
/**
 * @description
 * Checks if the user is a staff member (admin or attendant).
 * Staff run the lot: admins and attendants.
 * 
 * @param {any} user - The user object to check.
 * @returns {boolean} True if the user is a staff member, false otherwise.
 */
export const isStaffUser = (user) => user?.role === 'admin' || user?.role === 'attendant';

// Lengths of stay and added time go in 15-minute steps (0.25, 0.5, … hours).
export const STEP_MINUTES = 15;

/**
 * @description
 * Checks a length of time given in hours (e.g. 1.25 = 1 h 15 min). Returns hours.
 * 
 * @param {any} value - The input value representing the length of time in hours.
 * @param {Object} options - Optional configuration object.
 * @param {number} options.max - The maximum allowed hours.
 * @param {string} options.label - The label for the error message.
 * @returns {number} The validated length of time in hours.
 * @throws {HttpError} If the input value is invalid or exceeds the maximum allowed hours.
 */
export function checkHours(value, { max = RESERVE_MAX_HOURS, label = "how long you'll park" } = {}) {
  const hours = Number(value);
  const minutes = Math.round(hours * 60);
  // Check if the input value is a valid number and if the minutes are in 15-minute steps.
  // Also ensure the minutes are within the allowed range.
  if (!Number.isFinite(hours) || Math.abs(hours * 60 - minutes) > 1e-6 || minutes % STEP_MINUTES || minutes < STEP_MINUTES || minutes > max * 60) {
    throw new HttpError(400, `Choose ${label}: ${STEP_MINUTES} minutes to ${max} hours, in ${STEP_MINUTES}-minute steps.`);
  }
  return minutes / 60; // Convert minutes back to hours.
}

/**
 * @description
 * Calculates the price for a given length of time at the hourly rate,
 * rounded to the nearest cent.
 * 
 * @param {number} rateCents - The hourly rate in cents.
 * @param {number} hours - The length of time in hours.
 * @returns {number} The total price in cents.
 */
export const priceFor = (rateCents, hours) => Math.round((rateCents ?? 0) * hours);

/**
 * @description
 * Formats a length of time in hours as a human-readable string.
 * 
 * @param {number} hours - The length of time in hours.
 * @returns {string} The formatted string representing the length of time.
 * @example
 * formatHours(1.25) // '1 h 15 min'
 * formatHours(0.5)  // '30 min'
 * formatHours(2)    // '2 h'
 */
export function formatHours(hours) {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

/**
 * @description
 * Validates and parses the arrival time for a reservation.
 * 
 * @param {string} value - The arrival time as a string.
 * @returns {Date} The parsed arrival time.
 * @throws {HttpError} If the arrival time is invalid or out of range.
 */
export function checkArrival(value) {
  const when = new Date(value); // Parse the arrival time string into a Date object.
  // Check if the arrival time is valid and within the allowed range.
  if (!value || Number.isNaN(when.getTime())) throw new HttpError(400, 'Choose an arrival time.');
  const now = Date.now(); // Get the current timestamp in milliseconds.
  // Check if the arrival time is in the past.
  if (when.getTime() < now - 5 * 60 * 1000) throw new HttpError(400, 'The arrival time is in the past.');
  // Check if the arrival time is too far in the future.
  if (when.getTime() > now + RESERVE_MAX_HOURS_AHEAD * 60 * 60 * 1000) {
    const ahead = RESERVE_MAX_HOURS_AHEAD === 1 ? '1 hour' : `${RESERVE_MAX_HOURS_AHEAD} hours`;
    throw new HttpError(400, `Spots can only be reserved up to ${ahead} ahead.`);
  }
  return when; // Return the parsed arrival time.
}

/**
 * @description
 * Validates and parses the reservation time for a reservation.
 * 
 * @param {Object} body - The request body containing the reservation details.
 * @returns {{ hours: number, when: Date }} The parsed reservation time.
 * @throws {HttpError} If the reservation time is invalid or out of range.
 */
export function checkReservationTime(body) {
  return { hours: checkHours(body?.hours), when: checkArrival(body?.reservedFor) };
}

/**
 * @description
 * Normalizes a phone number to the format 123-456-7890.
 * 
 * @param {string} value - The phone number as a string.
 * @returns {string|null} The normalized phone number, or null if empty.
 * @throws {HttpError} If the phone number is invalid.
 * @example
 * normalizePhone('1234567890'); // '123-456-7890'
 * normalizePhone(''); // null
 * normalizePhone('123-456-7890'); // '123-456-7890'
 */
export function normalizePhone(value) {
  const raw = String(value ?? '').trim(); // Remove leading and trailing whitespace.
  // Check if the phone number is empty.
  // Return null if the phone number is empty.
  if (!raw) return null;
  const digits = raw.replace(/\D/g, ''); // Extract only the digits from the phone number.
  // Check if the phone number has exactly 10 digits.
  // Throw an error if the phone number does not have exactly 10 digits.
  if (digits.length !== 10) throw new HttpError(400, 'Enter the phone number as 123-456-7890.');
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}


const PLATE = /^[A-Z0-9][A-Z0-9 -]{0,14}[A-Z0-9]$/;

/**
 * @description
 * Normalizes a license plate to the format of 2–16 letters, numbers, spaces, or dashes.
 * Upper-cases and tidies a plate; returns null when empty, throws when invalid.
 * 
 * @param {string} value - The license plate as a string.
 * @param {{ required?: boolean }} [options] - Options for normalization.
 * @returns {string|null} The normalized license plate, or null if empty.
 * @throws {HttpError} If the license plate is invalid or required but empty.
 * @example
 * normalizePlate('abc123'); // 'ABC123'
 * normalizePlate(''); // null
 * normalizePlate('abc123', { required: true }); // 'ABC123'
 */
export function normalizePlate(value, { required = false } = {}) {
  const plate = String(value ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  // Check if the license plate is empty.
  // Return null if the license plate is empty and not required.
  // Throw an error if the license plate is empty and required.
  if (!plate) {
    if (required) throw new HttpError(400, 'Enter a plate number.');
    return null;
  }
  // Check if the license plate is valid according to the PLATE regex.
  // Throw an error if the license plate is invalid.
  if (!PLATE.test(plate)) throw new HttpError(400, 'Plates use 2–16 letters, numbers, spaces or dashes.');
  return plate;
}

/**
 * @description
 * Upserts a vehicle by its license plate, returning the vehicle ID.
 * Inserts the vehicle if it doesn't exist, otherwise updates the existing record.
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {string} plate - The license plate of the vehicle.
 * @returns {Promise<number>} The ID of the vehicle.
 */
export async function upsertVehicle(conn, plate) {
  const [r] = await conn.execute(
    'INSERT INTO vehicles (plate) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
    [plate]
  );
  return r.insertId; // Return the ID of the inserted or updated vehicle.
}

/**
 * @description
 * Customers may only use cars saved under their account; staff may use any plate.
 * This function returns the vehicle ID for a given license plate, ensuring the user has access to it.
 * Staff users can access any vehicle, while regular users can only access vehicles they own.
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {string} plate - The license plate of the vehicle.
 * @param {object} user - The user requesting access to the vehicle.
 * @returns {Promise<number>} The ID of the vehicle.
 * @throws {HttpError} If the user does not have access to the vehicle.
 */
export async function vehicleForUser(conn, plate, user) {
  // Check if the user is a staff member.
  // If the user is a staff member, they can access any vehicle.
  if (isStaffUser(user)) return upsertVehicle(conn, plate);
  const [[v]] = await conn.execute('SELECT id, owner_user_id FROM vehicles WHERE plate = ?', [plate]);
  // Check if the vehicle exists and if the user owns it.
  // If the vehicle does not exist or the user does not own it, throw an error.
  if (!v || v.owner_user_id !== user.id) {
    throw new HttpError(403, `${plate} isn't one of your cars. Add it under Settings → My cars first.`);
  }
  return v.id;
}

/**
 * @description
 * Logs an activity in the database.
 * `details` is a small object (times, hours, codes)
 * shown on the admin Activities page;
 * it's stored as JSON so each viewer sees times in their own time zone.
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {object} options - The activity details.
 * @param {number|null} options.spotId - The ID of the spot involved.
 * @param {number|null} options.vehicleId - The ID of the vehicle involved.
 * @param {number|null} options.userId - The ID of the user involved.
 * @param {string} options.event - The type of event.
 * @param {number|null} options.amountCents - The amount in cents, if applicable.
 * @param {object|null} options.details - Additional details, stored as JSON.
 * @returns {Promise<void>} - A promise that resolves when the activity is logged.
 * @throws {HttpError} - Throws an error if the database operation fails.
 */
export async function logActivity(conn, { spotId = null, vehicleId = null, userId = null, event, amountCents = null, details = null }) {
  let json = details ? JSON.stringify(details) : null;
  // Truncate the JSON if it exceeds 255 characters to avoid database errors.
  if (json && json.length > 255) json = JSON.stringify({ note: String(details.note ?? '').slice(0, 200) || 'Details too long to store' });
  await conn.execute(
    'INSERT INTO activity_log (spot_id, vehicle_id, user_id, event, amount_cents, details, created_at) VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())',
    [spotId, vehicleId, userId, String(event).slice(0, 40), amountCents, json]
  );
}

/**
 * @description
 * Locks a spot row for the rest of the transaction and returns it with its open session.
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {string} code - The code of the spot to lock.
 * @returns {Promise<{spot: object, session: object|null}>} - The locked spot and its open session, if any.
 * @throws {HttpError} - Throws a 404 error if the spot does not exist.
 */
export async function lockSpot(conn, code) {
  const [[spot]] = await conn.execute('SELECT id, code FROM spots WHERE code = ? AND is_active = 1 FOR UPDATE', [
    String(code ?? '').toUpperCase(),
  ]);
  // Throw a 404 error if the spot does not exist.
  // This ensures that the caller can handle the case where the spot is not found.
  if (!spot) throw new HttpError(404, 'That spot does not exist.');
  const [[session]] = await conn.execute(
    'SELECT id, kind, vehicle_id, created_by, customer_id FROM parking_sessions WHERE spot_id = ? AND ended_at IS NULL',
    [spot.id]
  );
  return { spot, session: session || null };
}

/**
 * @description
 * Ends a parking session by setting its `ended_at` timestamp and recording the reason.
 * 
 * Reason: 'checked_in' | 'checked_out' | 'cancelled' | 'no_show' | 'admin'
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {number} sessionId - The ID of the session to end.
 * @param {number} userId - The ID of the user ending the session.
 * @param {string} reason - The reason for ending the session.
 * @returns {Promise<void>} - A promise that resolves when the session is ended.
 * @throws {HttpError} - Throws an error if the database operation fails.
 */

export async function endSession(conn, sessionId, userId, reason) {
  await conn.execute(
    'UPDATE parking_sessions SET ended_at = UTC_TIMESTAMP(), ended_by = ?, end_reason = ? WHERE id = ?',
    [userId, reason, sessionId]
  );
}

/**
 * @description
 * Asserts that a vehicle does not have an open session at any spot.
 * Throws a friendly 409 if this vehicle already has an open session somewhere.
 * This is what keeps every car to one spot (the database enforces it too).
 * 
 * @param {import('mysql2/promise').Pool} conn - The database connection.
 * @param {number} vehicleId - The ID of the vehicle to check.
 * @param {string} plate - The license plate of the vehicle for the error message.
 * @returns {Promise<void>} - A promise that resolves if the vehicle is free.
 * @throws {HttpError} - Throws a 409 error if the vehicle has an open session.
 */
export async function assertVehicleFree(conn, vehicleId, plate) {
  // If no vehicle ID is provided, skip the check.
  if (!vehicleId) return;
  // Query the database for any open sessions associated with the vehicle.
  const [[open]] = await conn.execute(
    `SELECT s.code, ps.kind FROM parking_sessions ps JOIN spots s ON s.id = ps.spot_id
     WHERE ps.vehicle_id = ? AND ps.ended_at IS NULL`,
    [vehicleId]
  );
  // If an open session is found, throw a 409 error with a friendly message.
  if (open) {
    // Determine the appropriate message based on the session kind.
    const what = open.kind === 'parked' ? 'is already parked in' : 'already has a reservation for';
    // Throw a 409 error with a friendly message indicating the vehicle's current status.
    throw new HttpError(409, `${plate} ${what} ${open.code}.`);
  }
}
