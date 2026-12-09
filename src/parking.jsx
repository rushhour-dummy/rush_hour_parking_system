// Import the React hooks and context API for managing state and side effects.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; 
import { api } from './api.js'; // Import the API client for making requests to the backend.
import { useAuth } from './auth.jsx'; // Import the authentication hook for accessing the current user.
import { spotId } from './data.js'; // Import the utility function for generating spot IDs.
import { useSettings } from './settings.jsx'; // Import the settings hook for accessing application settings.

// One shared copy of the parking data from the database, used by the dashboard,
// Settings and the admin page. Refreshes after every change and every 15 s, so
// several people working at once see each other's updates.
const ParkingContext = createContext(null);
const REFRESH_MS = 15000;
const DEFAULT_RULES = { graceMinutes: 15, maxHoursAhead: 1, maxHours: 12 };

/**
 * @description
 * Formats a given ISO date string into a human-readable time string.
 * 
 * @param {string} iso - The ISO date string to format.
 * @param {string} timeFormat - The time format to use ('12h' or '24h').
 * @returns {string} - The formatted time string.
 */
export function formatTime(iso, timeFormat) {
  // Check if the ISO date string is valid.
  // If it's not, return an empty string.
  if (!iso) return '';
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: timeFormat === '12h' });
  const today = new Date().toDateString() === d.toDateString();
  return today ? time : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
}

/**
 * @description
 * Formats a given amount in cents into a human-readable currency string.
 * 
 * @param {number} cents - The amount in cents to format.
 * @returns {string} - The formatted currency string.
 */
export const money = (cents) => `$${((cents ?? 0) / 100).toFixed(2)}`;

// Lengths of stay and added time go in 15-minute steps: 0.25, 0.5, … hours.
export const STEP_HOURS = 0.25;
/**
 * @description
 * Generates an array of duration options in 15-minute steps up to the specified maximum hours.
 * 
 * @param {number} maxHours - The maximum number of hours for the duration options.
 * @returns {number[]} - An array of duration options in hours.
 */
export const durationOptions = (maxHours) =>
  Array.from({ length: Math.max(0, Math.round(maxHours / STEP_HOURS)) }, (_, i) => (i + 1) * STEP_HOURS);

/**
 * @description
 * Formats a given number of hours into a human-readable duration string.
 * 
 * @param {number} hours - The number of hours to format.
 * @returns {string} - The formatted duration string.
 * @example
 * formatHours(1.25) // '1 h 15 min'
 * formatHours(0.5)  // '30 min'
 * formatHours(2)    // '2 h'
 */
export function formatHours(hours) {
  const total = Math.round((hours ?? 0) * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

/**
 * @description
 * Calculates the price in cents for a given hourly rate and number of hours.
 * Same rounding as the server: hourly rate (dollars) × hours, to the cent.
 * 
 * @param {number} rate - The hourly rate in dollars.
 * @param {number} hours - The number of hours to calculate the price for.
 * @returns {number|null} - The calculated price in cents, or null if the rate is null.
 */
export const priceCents = (rate, hours) => (rate != null ? Math.round(Math.round(rate * 100) * hours) : null);

/**
 * @description
 * Formats a given duration in milliseconds into a human-readable duration string.
 * 
 * @param {number} ms - The duration in milliseconds to format.
 * @returns {string} - The formatted duration string.
 * @example
 * duration(7500000) // '2 h 5 min'
 * duration(1800000) // '30 min'
 */
function duration(ms) {
  const mins = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

/**
 * @description
 * Generates a checkout note for a given parking spot, indicating the remaining paid time.
 * Check-out warning: paid time that's left over isn't refunded.
 * 
 * @param {Object} spot - The parking spot object containing paidUntilMs and paidUntil.
 * @returns {string} - The checkout note string, or an empty string if no paid time remains.
 */
export function checkoutNote(spot) {
  // Check if there is any paid time remaining.
  // If there is no paid time, return an empty string.
  if (!spot?.paidUntilMs) return '';
  const left = spot.paidUntilMs - Date.now();
  // If the remaining paid time is less than or equal to zero, return an empty string.
  if (left <= 0) return '';
  // Otherwise, generate the checkout note with the remaining paid time.
  return `Your paid time runs until ${spot.paidUntil}. Checking out now won't refund the remaining ${duration(left)}.`;
}

/**
 * @description
 * Provides the context for the parking system,
 * including floors, spots, activity log, vehicles,
 * hourly rate, lot info, rules, and error state.
 * 
 * @param {Object} props - The component props.
 * @param {React.ReactNode} props.children - The child elements to render within the provider.
 * @returns {JSX.Element} - The JSX element rendering the parking context provider.
 */
export function ParkingProvider({ children }) {
  const { settings } = useSettings();
  const { user } = useAuth();
  const userId = user?.id;
  const startLevel = settings.defaultLevel || 'L1';

  const [floors, setFloors] = useState([]);
  const [rawSpots, setRawSpots] = useState([]);
  const [rawLog, setRawLog] = useState([]);
  const [rawVehicles, setRawVehicles] = useState([]);
  const [hourlyRate, setHourlyRateState] = useState(null);
  const [lotInfo, setLotInfo] = useState({ lotName: '', address: '' });
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [changes, setChanges] = useState(0); // bumps after every change made here
  const [level, setLevelState] = useState(startLevel);
  const [selected, setSelected] = useState(spotId(startLevel, 3));

  // Refresh the parking data from the API.
  const refresh = useCallback(async () => {
    try {
      // Attempt to fetch the latest parking data from the API.
      const none = (key) => Promise.resolve({ [key]: [] });
      const [s, a, lot, v] = await Promise.all([
        api('/spots'),
        userId ? api('/activity?limit=8') : none('entries'),
        api('/lot'),
        userId ? api('/me/vehicles') : none('vehicles'),
      ]);
      setHourlyRateState(lot.hourlyRate);
      setLotInfo({ lotName: lot.lotName ?? '', address: lot.address ?? '' });
      setRules({ ...DEFAULT_RULES, ...lot.rules });
      setFloors(s.floors);
      setRawSpots(s.spots);
      setRawLog(a.entries);
      setRawVehicles(v.vehicles);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setReady(true);
    }
  }, [userId]);

  // Effect to refresh the parking data periodically.
  // This ensures that the parking system stays up-to-date with the latest information from the API.
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  // If the chosen level doesn't exist in the database, fall back to the first one.
  useEffect(() => {
    // Check if the current level exists in the floors array.
    // If it doesn't, fall back to the first level in the array.
    if (floors.length && !floors.some((f) => f.code === level)) {
      setLevelState(floors[0].code);
      setSelected(spotId(floors[0].code, 1));
    }
  }, [floors, level]);

  const tf = settings.timeFormat; // Time format for displaying times in the parking system.
  // Memoized calculation of all spots with additional derived fields.
  // This includes calculating hold times, paid times, and time labels for each spot.
  // The result is memoized to avoid unnecessary recalculations when rawSpots, tf, or rules.graceMinutes haven't changed.
  const allSpots = useMemo(
    () =>
      rawSpots.map((s) => {
        const holdUntil = s.reservedFor
          ? new Date(new Date(s.reservedFor).getTime() + rules.graceMinutes * 60000).toISOString()
          : null;
        let timeLabel = '';
        // Check the status of the spot and set the appropriate time label.
        // If the spot is occupied, display the time since it was occupied.
        if (s.status === 'occupied' && s.since) timeLabel = `since ${formatTime(s.since, tf)}`;
        // Check if the spot is reserved and set the appropriate time label.
        // If the spot is reserved, display the time it is reserved for or the time since it was held.
        // If the spot is reserved but has no reservedFor time, display the time since it was held.
        // If the spot is reserved, display the time it is reserved for or the time since it was held.
        if (s.status === 'reserved') {
          timeLabel = s.reservedFor ? `arrives ${formatTime(s.reservedFor, tf)}` : s.since ? `held since ${formatTime(s.since, tf)}` : '';
        }
        // A checked-in reservation keeps its paid length of stay.
        const paidUntilIso =
          s.status === 'occupied' && s.reservedMinutes && s.since
            ? new Date(new Date(s.since).getTime() + s.reservedMinutes * 60000).toISOString()
            : null;
        // Return the spot object with all derived fields.
        return {
          id: s.code,
          level: s.floor,
          number: s.number,
          paidUntil: formatTime(paidUntilIso, tf),
          paidUntilMs: paidUntilIso ? Date.parse(paidUntilIso) : null,
          reservedForIso: s.reservedFor ?? null,
          status: s.status,
          mine: Boolean(s.mine),
          plate: s.plate ?? '',
          since: formatTime(s.since, tf),
          reservedFor: formatTime(s.reservedFor, tf),
          holdUntil: formatTime(holdUntil, tf),
          reservedHours: s.reservedMinutes ? s.reservedMinutes / 60 : null,
          reservedAmountCents: s.reservedAmountCents ?? null,
          customerName: s.customerName ?? '', // staff only
          customerEmail: s.customerEmail ?? '',
          hasDeadline: Boolean(s.reservedFor),
          timeLabel,
        };
      }),
    [rawSpots, tf, rules.graceMinutes]
  );

  // Memoized calculation of spots on the current level.
  // This ensures that the list of spots is only recalculated when allSpots or level changes.
  const levelSpots = useMemo(() => allSpots.filter((s) => s.level === level), [allSpots, level]);

  // Memoized calculation of spot counts on the current level.
  // The counts object contains the number of free, occupied, and reserved spots on the current level.
  // This ensures that the counts are only recalculated when levelSpots changes.
  const counts = useMemo(() => {
    const c = { free: 0, occupied: 0, reserved: 0 };
    levelSpots.forEach((s) => c[s.status]++);
    return c;
  }, [levelSpots]);

  // Memoized calculation of total spot counts across all levels.
  // The totals object contains the total number of spots and the counts of free, occupied, and reserved spots.
  // This ensures that the totals are only recalculated when allSpots changes.
  const totals = useMemo(() => {
    const c = { total: 0, free: 0, occupied: 0, reserved: 0 };
    allSpots.forEach((s) => {
      c.total++;
      c[s.status]++;
    });
    return c; // Return the totals object.
  }, [allSpots]);

  // Memoized calculation of the log entries.
  // The log array contains formatted log entries with time, plate, spot, event, and amount.
  // This ensures that the log is only recalculated when rawLog or tf changes.
  const log = useMemo(
    () =>
      rawLog.map((e) => ({
        key: e.id,
        time: formatTime(e.time, tf),
        plate: e.plate || '—',
        spot: e.spot || '—',
        event: e.event,
        amount: e.amount_cents != null ? money(e.amount_cents) : '—',
      })),
    [rawLog, tf]
  );

  // My cars: status is 'parked', 'reserved' or null (free to use).
  // The myVehicles array contains the vehicles with their reservedFor time formatted.
  // This ensures that the list of vehicles is only recalculated when rawVehicles or tf changes.
  const myVehicles = useMemo(
    () => rawVehicles.map((v) => ({ ...v, reservedFor: formatTime(v.reservedFor, tf) })),
    [rawVehicles, tf]
  );

  /**
   * @description
   * Executes a mutation request and refreshes the data afterward.
   * In other words, run a change, then reload so the screen matches the database.
   * 
   * @param {Function} request - A function that performs the API request.
   * @returns {Promise<any>} The result of the API request.
   */
  async function mutate(request) {
    try {
      // Attempt to execute the mutation request.
      return await request();
    } finally {
      await refresh(); // Refresh the data after the mutation.
      setChanges((n) => n + 1); // Increment the changes counter.
    }
  }

  /**
   * @description
   * Sets the current level and updates the selected spot accordingly.
   * This ensures that the selected spot is updated to the first spot on the new level.
   * 
   * @param {string} next - The next level to set.
   * @returns {void}
   * @example
   * setLevel('2');
   * Sets the current level to '2' and selects the first spot on that level.
   */
  function setLevel(next) {
    setLevelState(next);
    setSelected(spotId(next, 1));
  }

  /**
   * @description
   * Checks in a vehicle at the current level and updates the selected spot accordingly.
   * 
   * @param {string} plate - The license plate of the vehicle to check in.
   * @returns {Promise<{ spot: string, chargedCents: number }>} The result of the check-in operation.
   * @example
   * checkIn('ABC123');
   * Checks in the vehicle with license plate 'ABC123' at the current level.
   */
  async function checkIn(plate) {
    const r = await mutate(() => api('/check-in', { method: 'POST', body: { plate, floor: level } }));
    const parkedLevel = r.spot.split('-')[0];
    if (parkedLevel !== level) setLevelState(parkedLevel);
    setSelected(r.spot);
    return r; // { spot, chargedCents }
  }

  // Find the currently selected spot from the list of all spots.
  // This is used to determine the status of the selected spot and other related information.
  const selectedSpot = allSpots.find((s) => s.id === selected);

  // The value object contains all the state and functions related to the parking system.
  // It is used to provide a single source of truth for the UI and other components.
  const value = {
    ready,
    error,
    refresh,
    changes,
    floors,
    level,
    setLevel,
    levelSpots,
    counts,
    allSpots,
    totals,
    log,
    rules,
    selected,
    selectedSpot,
    selectedStatus: selectedSpot?.status ?? 'free',
    select: setSelected,
    myVehicles,
    // Hold a spot for one of my cars. `reservedFor` is an ISO time; `hours` a whole number.
    reserve: (code, { plate, reservedFor, hours }) =>
      mutate(() => api(`/spots/${code}/reserve`, { method: 'POST', body: { plate, reservedFor, hours } })),
    release: () => mutate(() => api(`/spots/${selected}/release`, { method: 'POST' })),
    // Add paid time to one of my parked cars (processed now).
    addTime: (code, hours) => mutate(() => api(`/spots/${code}/extend`, { method: 'POST', body: { hours } })),
    releaseSpot: (code) => mutate(() => api(`/spots/${code}/release`, { method: 'POST' })),
    checkIn,
    addVehicle: async (plate) => {
      const d = await api('/me/vehicles', { method: 'POST', body: { plate } });
      setRawVehicles(d.vehicles);
    },
    removeVehicle: async (id) => {
      const d = await api(`/me/vehicles/${id}`, { method: 'DELETE' });
      setRawVehicles(d.vehicles);
    },
    hourlyRate, // number of dollars, or null when not set
    lotName: lotInfo.lotName, // set by admins, shown to everyone
    address: lotInfo.address,
    // Admin only (the server checks the role). Send any of { hourlyRate, lotName, address }.
    setLotSettings: async (changes) => {
      const d = await api('/admin/lot', { method: 'PUT', body: changes });
      setHourlyRateState(d.hourlyRate);
      setLotInfo({ lotName: d.lotName, address: d.address });
      return d;
    },
    // Reserve a free spot for a customer, with one of their cars.
    adminReserve: (code, { userId, vehicleId, reservedFor, hours }) =>
      mutate(() => api(`/admin/spots/${code}/reserve`, { method: 'POST', body: { userId, vehicleId, reservedFor, hours } })),
    setSpotStatus: (id, status, plate) =>
      mutate(() => api(`/admin/spots/${id}/status`, { method: 'POST', body: { status, plate: plate || null } })),
    // Staff: change a reservation's arrival time and/or length.
    staffEditReservation: (code, changes) => mutate(() => api(`/admin/spots/${code}/reservation`, { method: 'PATCH', body: changes })),
    // Staff: add paid time to an occupied spot (the extra cost is processed now).
    staffAddTime: (code, hours) => mutate(() => api(`/admin/spots/${code}/extend`, { method: 'POST', body: { hours } })),
    // Admin: the lot's levels and spots (Manage parking lot).
    addLevel: (name, spots) => mutate(() => api('/admin/floors', { method: 'POST', body: { name, spots } })),
    renameLevel: (code, name) => mutate(() => api(`/admin/floors/${code}`, { method: 'PATCH', body: { name } })),
    removeLevel: (code) => mutate(() => api(`/admin/floors/${code}`, { method: 'DELETE' })),
    addSpots: (code, count) => mutate(() => api(`/admin/floors/${code}/spots`, { method: 'POST', body: { count } })),
    removeSpots: (codes) => mutate(() => api('/admin/spots/remove', { method: 'POST', body: { codes } })),
    reopenSession: (sessionId) => mutate(() => api(`/admin/sessions/${sessionId}/reopen`, { method: 'POST' })),
  };

  // Render the parking context provider with the current value.
  return <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>;
}

/**
 * @description
 * Custom hook to access the parking store context.
 * which contains the current state and functions related to the parking system.
 * 
 * @returns {Object} The parking store context value.
 * @example
 * const parkingStore = useParkingStore();
 * console.log(parkingStore.selectedSpot);
 */
export function useParkingStore() {
  return useContext(ParkingContext);
}
