// import React hooks and utility functions for the admin reserve dialog.
import { useEffect, useMemo, useRef, useState } from 'react';

// import the API client for making requests to the backend.
import { api } from '../api.js';

// import parking-related utilities and the parking store hook.
import { durationOptions, formatHours, money, priceCents, useParkingStore } from '../parking.jsx';

// Staff: reserve a free spot for a registered customer, with one of their cars.
// Same rules as a customer's own reservation; the customer is charged for a no-show.

// pad a number with leading zeros to ensure two digits.
const pad = (n) => String(n).padStart(2, '0');
// convert a Date object to a local input string for the datetime-local input.
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * function that generates the default arrival time,
 * 15 minutes from now, rounded to the nearest 5-minute interval.
 * 
 * @returns {string} The default arrival time as a local input string.
 */
function defaultArrival() {
  // create a Date object for 15 minutes from now.
  const d = new Date(Date.now() + 15 * 60000);
  // round the minutes to the nearest 5-minute interval.
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return toLocalInput(d); // return the default arrival time as a local input string.
}

/**
 * Admin reserve dialog component.
 * @param {Object} props - The component props.
 * @param {boolean} props.open - Whether the dialog is open.
 * @param {string} props.spotCode - The code of the parking spot.
 * @param {Function} props.onClose - Function to call when the dialog is closed.
 * @param {Function} props.onReserve - Function to call when a reservation is made.
 * @returns {JSX.Element} The rendered dialog component.
 */
export default function AdminReserveDialog({ open, spotCode, onClose, onReserve }) {
  const { hourlyRate: rate, rules } = useParkingStore();
  const dialogRef = useRef(null);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState('');
  const [cars, setCars] = useState(null); // null while loading
  const [vehicleId, setVehicleId] = useState('');
  const [arrival, setArrival] = useState(defaultArrival);
  const [hours, setHours] = useState(2);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Open: reset the form and load the customer list.
  useEffect(() => {
    // reset the form and load the customer list when the dialog is opened.
    const d = dialogRef.current;
    // check if the dialog reference exists.
    // if it doesn't exist, exit early.
    if (!d) return;
    // if exists, check if the dialog should be opened.
    if (open && !d.open) {
      setSearch('');
      setUserId('');
      setCars(null);
      setVehicleId('');
      setArrival(defaultArrival());
      setHours(2);
      setError('');
      setBusy(false);
      api('/admin/customers')
        .then((r) => setCustomers(r.customers))
        .catch((err) => setError(err.message));
      d.showModal();
    }
    // if the dialog should be closed, close it.
    if (!open && d.open) d.close();
  }, [open]);

  // Customer chosen: load their cars and pick the first free one.
  useEffect(() => {
    // if no user is selected, exit early.
    if (!userId) return;
    setCars(null); // reset the cars list while loading.
    setVehicleId(''); // reset the selected vehicle while loading.

    // load the cars for the selected user.
    api(`/admin/users/${userId}/vehicles`)
      .then((r) => {
        setCars(r.vehicles); // update the cars list with the loaded vehicles.
        // find the first free vehicle and set it as the selected vehicle.
        const first = r.vehicles.find((v) => !v.status);
        setVehicleId(first ? String(first.id) : ''); // set the selected vehicle to the first free one, or empty if none are free.
      })
      .catch((err) => setError(err.message)); // handle errors while loading the cars.
  }, [userId]);

  /**
   * Filter customers based on the search query.
   * Returns an array of customers whose name or email matches the search query.
   */
  const matches = useMemo(() => {
    // trim and convert the search query to lowercase for consistent matching.
    const q = search.trim().toLowerCase();
    // return the filtered customers based on the search query.
    return customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  }, [customers, search]);

  /**
   * Calculate the current time,
   * minimum and maximum allowed arrival times,
   * and the cost of the reservation.
   * Used to set the input constraints and display the calculated cost.
   */
  const now = new Date();
  const min = toLocalInput(now);
  const max = toLocalInput(new Date(now.getTime() + rules.maxHoursAhead * 3600000));
  const costCents = priceCents(rate, hours);
  const customer = customers.find((c) => String(c.id) === userId);

  /**
   * Handle the form submission for reserving a spot for a customer.
   * Validates the customer, vehicle, and arrival time before making the reservation.
   * Sets error messages if any validation fails.
   * Calls the onReserve function with the reservation details if validation passes.
   * Closes the dialog after a successful reservation.
   * 
   * @param {Event} e - The form submission event.
   * @returns {Promise<void>} - A promise that resolves when the form submission handling is complete.
   */
  async function handleSubmit(e) {
    e.preventDefault(); // Prevent the default form submission behavior.
    // Validate the vehicle
    // if no vehicle is selected, set an error message.
    if (!userId) return setError('Choose a customer.');
    // Validate the vehicle
    // if no vehicle is selected, set an error message.
    if (!vehicleId) return setError("Choose one of the customer's cars.");
    const when = new Date(arrival); // Convert the arrival time string to a Date object.
    // Validate the arrival time
    // if no arrival time is selected or it is invalid, set an error message.
    if (!arrival || Number.isNaN(when.getTime())) return setError('Choose an arrival time.');
    setError(''); // Clear any previous error messages.
    setBusy(true); // Indicate that the form submission is in progress.
    // Attempt to make the reservation.
    try {
      // Call the onReserve function with the reservation details.
      await onReserve({ userId: Number(userId), vehicleId: Number(vehicleId), reservedFor: when.toISOString(), hours });
      onClose(); // Close the dialog after a successful reservation.
    } catch (err) {
      setError(err.message); 
      setBusy(false);
    }
  }

  // Render the admin reserve dialog.
  return (
    <dialog
      ref={dialogRef}
      className="auth-modal reserve-modal"
      aria-labelledby="admin-reserve-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {open && (
        <form className="auth-body" onSubmit={handleSubmit} noValidate>
          <div className="auth-head">
            <h2 id="admin-reserve-title" className="auth-title">
              Reserve <span className="mono">{spotCode}</span> for a customer
            </h2>
            <button type="button" className="close-btn" aria-label="Close" onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <label className="form-field">
            <span>Find customer</span>
            <input type="search" placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Customer</span>
            <select value={userId} onChange={(e) => { setUserId(e.target.value); setError(''); }}>
              <option value="">{matches.length ? 'Choose a customer…' : 'No customers match'}</option>
              {matches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.email}
                </option>
              ))}
            </select>
          </label>

          {userId && (
            <label className="form-field">
              <span>Vehicle</span>
              {cars === null ? (
                <select disabled>
                  <option>Loading cars…</option>
                </select>
              ) : cars.length === 0 ? (
                <span className="muted small field-hint">{customer?.name ?? 'This customer'} hasn't added any cars yet. They add them under Settings → My cars.</span>
              ) : (
                <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                  {!cars.some((c) => !c.status) && <option value="">All of this customer's cars are in use</option>}
                  {cars.map((c) => (
                    <option key={c.id} value={c.id} disabled={Boolean(c.status)}>
                      {c.plate}
                      {c.status ? ` · ${c.status} ${c.spot}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </label>
          )}

          <div className="form-grid reserve-grid">
            <label className="form-field">
              <span>Arrival time</span>
              <input type="datetime-local" value={arrival} min={min} max={max} step={300} onChange={(e) => setArrival(e.target.value)} />
            </label>
            <label className="form-field">
              <span>Length of stay</span>
              <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                {durationOptions(rules.maxHours).map((h) => (
                  <option key={h} value={h}>
                    {formatHours(h)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="reserve-summary">
            <div className="reserve-cost">
              <span>Reserved amount</span>
              <strong>{costCents != null ? money(costCents) : 'Rate not set'}</strong>
            </div>
          </div>
          <p className="muted small reserve-policy">
            Arrival can be up to {rules.maxHoursAhead === 1 ? '1 hour' : `${rules.maxHoursAhead} hours`} ahead. The fee is
            added to the customer's account as pending and processed when they check in. If the car isn't checked in within{' '}
            {rules.graceMinutes} minutes of arrival, the spot is released and the full fee is processed. The reservation appears
            on their Reservations page.
          </p>

          {error && (
            <div className="field-error" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Reserving…' : customer ? `Reserve for ${customer.name}` : 'Reserve'}
          </button>
        </form>
      )}
    </dialog>
  );
}
