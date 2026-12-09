// Display text shared by the components. The spots, floors, cars and accounts
// themselves now come from the database through the API.

/**
 * @description
 * Labels for the status of parking spots.
 */
export const STATUS_LABEL = {
  free: 'Open',
  occupied: 'Occupied',
  reserved: 'Reserved',
};

/**
 * @description
 * Detailed descriptions for the status of parking spots.
 */
export const STATUS_DETAIL = {
  free: 'Open now. Standard car spot near the elevator.',
  occupied: 'Vehicle parked.',
  reserved: 'Held for a reservation.',
};

/**
 * @description
 * Generate the ID for a parking spot based on its level and number.
 * 
 * @param {string} level - The level of the parking spot.
 * @param {number} n - The number of the parking spot.
 * @returns {string} - The ID of the parking spot.
 */
export function spotId(level, n) {
  return `${level}-${String(n).padStart(2, '0')}`;
}
