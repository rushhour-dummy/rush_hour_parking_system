import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatHours, formatTime, money } from '../parking.jsx';
import { useSettings } from '../settings.jsx';

// Admin only: everything that happened in the lot, newest first — reservations,
// time changes, cancellations, added time, check-ins and -outs, no-shows and
// changes to the lot itself.

/**
 * @description
 * Activity types available for filtering the activity log.
 * Each type corresponds to a specific category of activity in the parking lot.
 * The empty key represents all activity types.
 * Used to populate the activity type filter dropdown.
 * 
 * @constant {Array<{key: string, label: string}>} TYPES
 * @property {string} key - The key used to filter activities by type.
 * @property {string} label - The label displayed in the activity type filter dropdown.
 * @example
 * const activityTypeFilter = TYPES.find(type => type.key === 'reserved');
 * console.log(activityTypeFilter.label); // Output: 'Reservations made'
 */
const TYPES = [
  { key: '', label: 'All activity' },
  { key: 'reserved', label: 'Reservations made' },
  { key: 'edited', label: 'Time changes' },
  { key: 'time', label: 'Time added' },
  { key: 'cancelled', label: 'Cancellations' },
  { key: 'checkin', label: 'Check-ins' },
  { key: 'checkout', label: 'Check-outs' },
  { key: 'noshow', label: 'No-shows' },
  { key: 'lot', label: 'Lot changes' },
];

/**
 * @description Badge labels and CSS classes for each activity type.
 * @constant {Object.<string, [string, string]>} BADGE
 * @property {[string, string]} reserved - Badge for reservations.
 * @property {[string, string]} edited - Badge for time changes.
 * @property {[string, string]} time - Badge for time added.
 * @property {[string, string]} cancelled - Badge for cancellations.
 * @property {[string, string]} checkin - Badge for check-ins.
 * @property {[string, string]} checkout - Badge for check-outs.
 * @property {[string, string]} noshow - Badge for no-shows.
 * @property {[string, string]} lot - Badge for lot changes.
 * @property {[string, string]} other - Badge for other activities.
 * @example
 * const badge = BADGE.reserved;
 * console.log(badge[0]); // Output: 'Reservation'
 * console.log(badge[1]); // Output: 'badge-reserved'
 */
const BADGE = {
  reserved: ['Reservation', 'badge-reserved'],
  edited: ['Time change', 'badge-info'],
  time: ['Time added', 'badge-info'],
  cancelled: ['Cancelled', 'badge-neutral'],
  checkin: ['Check-in', 'badge-occupied'],
  checkout: ['Check-out', 'badge-neutral'],
  noshow: ['No-show', 'badge-danger'],
  lot: ['Lot', 'badge-neutral'],
  other: ['Other', 'badge-neutral'],
};


/**
 * Time ranges available for filtering the activity log.
 * @constant {Array<{key: string, label: string}>} RANGES
 * @property {string} key - The key used to filter activities by time range.
 * @property {string} label - The label displayed in the time range filter dropdown.
 * @example
 * const timeRangeFilter = RANGES.find(range => range.key === 'today');
 * console.log(timeRangeFilter.label); // Output: 'Today'
 */
const RANGES = [
  { key: 'all', label: 'Any time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
];

/**
 * @description Returns the ISO string representing the start of the time range for the given key.
 * @param {string} key - The key of the time range.
 * @returns {string} The ISO string representing the start of the time range.
 * @example
 * const start = rangeStart('today');
 * console.log(start); // Output: '2024-06-05T00:00:00.000Z' (for today)
 */
function rangeStart(key) {
  if (key === 'today') {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }
  if (key === '7d' || key === '30d') return new Date(Date.now() - (key === '7d' ? 7 : 30) * 86400000).toISOString();
  return '';
}

/**
 * @description Formats hours as a readable string.
 * @param {number} h - The number of hours to format.
 * @returns {string} The formatted hours string.
 */
const hoursText = (h) => formatHours(h);

/**
 * @description Describes/Turns the stored details of an activity into one readable line.
 * @param {Object} e - The activity entry.
 * @param {string} tf - The time format to use for displaying times (in the viewer's zone).
 * @returns {string} The readable description of the activity details.
 */
function describe(e, tf) {
  const d = e.details; // Get the details object from the activity entry.
  if (!d) return ''; // Return an empty string if there are no details.
  const t = (iso) => (iso ? formatTime(iso, tf) : 'none'); // Format ISO time strings or return 'none' if missing.
  const parts = []; // Array to hold the parts of the readable description.
  if (d.customer && e.category === 'reserved') parts.push(`for ${d.customer}`); // Add customer information for reserved activities.
  if (Array.isArray(d.arrival)) { // Handle arrival time range.
    if (d.arrival[0] !== d.arrival[1] && t(d.arrival[0]) !== t(d.arrival[1])) parts.push(`arrival ${t(d.arrival[0])} → ${t(d.arrival[1])}`); // Add arrival time range if different.
  } else if (d.arrival) parts.push(`arrives ${t(d.arrival)}`); // Add single arrival time.
  if (Array.isArray(d.hours)) { // Handle hours range.
    if (d.hours[0] !== d.hours[1]) parts.push(`${hoursText(d.hours[0])} → ${hoursText(d.hours[1])}`); // Add hours range if different.
  } else if (d.hours) parts.push(hoursText(d.hours)); // Add single hours value.
  if (Array.isArray(d.fee) && d.fee[0] !== d.fee[1]) parts.push(`fee ${money(d.fee[0])} → ${money(d.fee[1])}`); // Add fee range if different.
  if (Array.isArray(d.paidUntil)) parts.push(`paid until ${d.paidUntil[0] ? `${t(d.paidUntil[0])} → ` : ''}${t(d.paidUntil[1])}`); // Add paid until range.
  if (Array.isArray(d.level)) parts.push(`${d.level[0]} → ${d.level[1]}`); // Add level range.
  else if (d.level) parts.push(d.level); // Add single level value.
  if (d.codes?.length) parts.push(d.codes.join(', ')); // Add codes list.
  else if (d.spots) parts.push(`${d.spots} ${d.spots === 1 ? 'spot' : 'spots'}`); // Add spots count.
  if (d.changed?.length) { // Handle changed fields.
    const names = { hourlyRate: 'hourly rate', lotName: 'lot name', address: 'address' }; // Map field names to readable names.
    parts.push(d.changed.map((k) => names[k] ?? k).join(', ')); // Add changed fields to the description.
  }
  if (d.note) parts.push(d.note); // Add note to the description.
  return parts.join(' · '); // Join all parts into a single readable line.
}

/**
 * @description This component renders the activities page, allowing users to view and filter activity entries.
 * @returns The activities page component.
 * @example
 * <ActivitiesPage />
 * @note This component relies on the `useSettings` hook and the `api` utility for data fetching.
 */
export default function ActivitiesPage() {
  const { settings } = useSettings(); // Get the current settings.
  const tf = settings.timeFormat; // Get the time format from the settings.
  const [type, setType] = useState(''); // Get the activity type filter.
  const [range, setRange] = useState('7d'); // Get the date range filter.
  const [query, setQuery] = useState(''); // Get the search query.
  const [search, setSearch] = useState(''); // Get the debounced search query.
  const [page, setPage] = useState(1); // Get the current page number.
  const [data, setData] = useState({ entries: [], total: 0, hasMore: false }); // Get the activity data.
  const [loading, setLoading] = useState(true); // Get the loading state.
  const [error, setError] = useState(''); // Get the error state.

  /**
   * @description Debounces the search query by 300ms to avoid excessive API calls.
   * This means that the search will only be triggered 300ms after the user stops typing.
   * @returns A cleanup function that clears the pending search timer.
   * @note This effect runs whenever the `query` state changes.
   */
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300); // Schedule the search after 300ms.
    return () => clearTimeout(timer); // Clear the pending search timer.
  }, [query]);

  /**
   * @description Loads activity data from the API based on the current filters and page.
   * @returns A promise that resolves when the data is loaded or an error occurs.
   * @example
   * load();
   * @note This callback depends on the `type`, `range`, `search`, and `page` states.
   */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (type) params.set('type', type);
      if (search) params.set('q', search);
      const from = rangeStart(range);
      if (from) params.set('from', from);
      setData(await api(`/admin/activity?${params}`));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, range, search, page]);

  // Reload activity data whenever the filters or page change.
  useEffect(() => {
    load();
  }, [load]);

  /**
   * @description Creates a handler that updates a filter and resets pagination to the first page.
   * In other words, ensuring that the user always sees the first page of results after changing a filter.
   * This helps to avoid confusion and provides a consistent user experience.
   * @param {Function} setter - The state setter used to update the filter.
   * @returns A function that updates the filter and resets the page.
   * @example
   * pick(setType)('reservation');
   */
  const pick = (setter) => (value) => {
    setter(value); // Update the filter.
    setPage(1); // Reset pagination to the first page.
  };

  /**
   * @description Formats the "by" field of an activity entry for display.
   * @param {Object} e - The activity entry.
   * @returns A string representing the user who performed the activity, including their role if applicable.
   * @example
   * who({ by: { name: 'John', role: 'admin' } }); // 'John (admin)'
   */
  const who = (e) => (e.by ? `${e.by.name}${e.by.role && e.by.role !== 'customer' ? ` (${e.by.role})` : ''}` : 'System');
  
  /**
   * @description Calculates the first and last activity numbers for the current page.
   * @returns {number} The index of the first activity on the current page.
   * @example
   * first; // 1 for the first page, 51 for the second page, etc.
   */
  const first = data.total ? (page - 1) * 50 + 1 : 0;
  
  /**
   * @description Calculates the last activity number for the current page.
   * @returns {number} The index of the last activity on the current page.
   * @example
   * last; // 50 for the first page, 100 for the second page, etc.
   */
  const last = (page - 1) * 50 + data.entries.length;

  // Render the activities page.
  return (
    <div className="page-stack admin">
      <header className="page-header">
        <div>
          <div className="muted small">Administration</div>
          <h1>Activities</h1>
          <p className="muted admin-blurb">Reservations, time changes, cancellations, added time and everything else in the lot.</p>
        </div>
        <button type="button" className="btn-outline btn-pad" onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </header>

      <div className="chip-row" role="group" aria-label="Type of activity">
        {TYPES.map((t) => (
          <button key={t.key} type="button" className={`chip${type === t.key ? ' is-active' : ''}`} aria-pressed={type === t.key} onClick={() => pick(setType)(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <section className="card admin-list" aria-labelledby="activity-title">
        <div className="admin-toolbar">
          <h2 id="activity-title">{data.total ? `Showing ${first}–${last} of ${data.total}` : 'No activity'}</h2>
          <div className="admin-filters">
            <label className="form-field inline-field">
              <span>When</span>
              <select value={range} onChange={(e) => pick(setRange)(e.target.value)}>
                {RANGES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field inline-field">
              <span>Search</span>
              <input type="search" placeholder="Spot, plate or person" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
            </label>
          </div>
        </div>

        {error && (
          <div className="admin-notice is-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {!data.entries.length ? (
          <div className="admin-empty">{loading ? 'Loading…' : 'Nothing matches these filters.'}</div>
        ) : (
          <>
            <div className="table-wrap only-desktop-block">
              <table className="activity-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Activity</th>
                    <th>Spot</th>
                    <th>Vehicle</th>
                    <th>Customer</th>
                    <th>Done by</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((e) => {
                    const [label, badge] = BADGE[e.category] ?? BADGE.other;
                    const detail = describe(e, tf);
                    return (
                      <tr key={e.id}>
                        <td className="mono cell-nowrap">{formatTime(e.time, tf)}</td>
                        <td>
                          <span className={`badge ${badge}`}>{label}</span>
                        </td>
                        <td className="cell-activity">
                          <div>{e.event}</div>
                          {detail && <div className="muted small">{detail}</div>}
                        </td>
                        <td className="mono">{e.spot ?? '—'}</td>
                        <td className="mono">{e.plate ?? '—'}</td>
                        <td>
                          {e.customer ? (
                            <>
                              <div>{e.customer.name}</div>
                              {e.customer.email && <div className="muted small">{e.customer.email}</div>}
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{who(e)}</td>
                        <td className="num mono">{e.amountCents != null ? money(e.amountCents) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="admin-cards only-mobile-block">
              {data.entries.map((e) => {
                const [label, badge] = BADGE[e.category] ?? BADGE.other;
                const detail = describe(e, tf);
                return (
                  <li key={e.id} className="admin-card">
                    <div className="admin-card-top">
                      <span className={`badge ${badge}`}>{label}</span>
                      <span className="mono muted small">{formatTime(e.time, tf)}</span>
                    </div>
                    <div>{e.event}</div>
                    {detail && <div className="muted small">{detail}</div>}
                    <div className="muted small">
                      {[e.spot, e.plate, e.customer?.name, `by ${who(e)}`].filter(Boolean).join(' · ')}
                      {e.amountCents != null && ` · ${money(e.amountCents)}`}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {(page > 1 || data.hasMore) && (
          <div className="pager">
            <button type="button" className="btn-outline btn-sm" disabled={page === 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Newer
            </button>
            <span className="muted small">Page {page}</span>
            <button type="button" className="btn-outline btn-sm" disabled={!data.hasMore || loading} onClick={() => setPage((p) => p + 1)}>
              Older
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
