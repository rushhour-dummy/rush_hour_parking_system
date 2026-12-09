// Import the necessary React hooks for managing state and side effects.
import { useEffect, useRef, useState } from 'react';
// Import the parking-related utility functions.
import { durationOptions, formatHours, money, priceCents } from '../parking.jsx';

// "Reserve this spot" pop-up: pick one of your cars, an arrival time and how long
// you'll park. The spot is held from now; the parking clock starts at check-in.

/**
 * @description
 * Pads a number with leading zeros to ensure it has at least two digits.
 * This is useful for formatting dates and times for input elements.
 * 
 * @param {number} n - The number to pad.
 * @returns {string} The padded number as a string.
 * @example pad(5) // "05"
 */
const pad = (n) => String(n).padStart(2, '0');
// <input type="datetime-local"> works in local time without a time zone.

/**
 * @description
 * Converts a Date object to a string in the format expected by the datetime-local input.
 * The format is "YYYY-MM-DDTHH:mm", which is required by the datetime-local input element.
 * This ensures that the date string is compatible with the datetime-local input element.
 * 
 * @param {Date} d - The Date object to convert.
 * @returns {string} The formatted date string.
 * @example toLocalInput(new Date()) // "2024-06-05T14:30"
 */
function toLocalInput(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/**
 * @description
 * Returns the default arrival time for the reservation dialog.
 * The default arrival time is 15 minutes from now, rounded up to the next 5-minute mark.
 * 
 * @returns {string} The formatted default arrival time for the datetime-local input.
 * @example defaultArrival() // "2024-06-05T14:45"
 */
function defaultArrival() {
  const d = new Date(Date.now() + 15 * 60000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0); // next 5-minute mark
  // Return the formatted default arrival time for the datetime-local input.
  return toLocalInput(d);
}

/**
 * @description
 * The reservation dialog component that allows users to reserve a parking spot.
 * It includes fields for selecting a car, arrival time, and duration.
 * 
 * @param {Object} props - The component props.
 * @param {boolean} props.open - Whether the dialog is open.
 * @param {string} props.spotCode - The code of the parking spot.
 * @param {Array} props.cars - The list of cars available for reservation.
 * @param {number} props.rate - The parking rate.
 * @param {Object} props.rules - The parking rules.
 * @param {Function} props.onClose - The callback function to close the dialog.
 * @param {Function} props.onReserve - The callback function to reserve the spot.
 * @param {Function} props.onAddCar - The callback function to add a new car.
 * @returns {JSX.Element} The reservation dialog component.
 */
export default function ReserveDialog({ open, spotCode, cars, rate, rules, onClose, onReserve, onAddCar }) {
  const dialogRef = useRef(null);
  const freeCars = cars.filter((c) => !c.status);
  const [plate, setPlate] = useState('');
  const [arrival, setArrival] = useState(defaultArrival);
  const [hours, setHours] = useState(2);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Effect to handle the opening and closing of the reservation dialog.
  // When the dialog is opened, it resets the form fields and shows the modal.
  // When the dialog is closed, it hides the modal.
  useEffect(() => {
    const d = dialogRef.current; // Get the dialog element reference.
    // If the dialog element reference is not available, exit early.
    if (!d) return;
    // If the dialog is open and not already shown, reset the form and show the modal.
    if (open && !d.open) {
      setPlate(freeCars[0]?.plate ?? '');
      setArrival(defaultArrival());
      setHours(2);
      setError('');
      setBusy(false);
      d.showModal();
    }
    // If the dialog is closed and currently shown, hide the modal.
    if (!open && d.open) d.close();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Calculate the current time, minimum and maximum arrival times, cost,
   * and hour options for the reservation form.
   */
  const now = new Date();
  // The current time is used to set the minimum arrival time.
  const min = toLocalInput(now);
  // The maximum arrival time is calculated based on the parking rules.
  const max = toLocalInput(new Date(now.getTime() + rules.maxHoursAhead * 3600000));
  // The cost is calculated based on the rate and duration.
  const costCents = priceCents(rate, hours);
  // The hour options are generated based on the maximum duration allowed.
  const hourOptions = durationOptions(rules.maxHours); // 15-minute steps

  /**
   * @description
   * Handle the form submission for making a reservation.
   * Validates the form fields, calls the onReserve function, and manages error and busy states.
   * 
   * @param {Event} e - The form submission event.
   * @returns {Promise<void>} A promise that resolves when the form submission is complete.
   */
  async function handleSubmit(e) {
    e.preventDefault(); // Prevent the default form submission behavior.
    // Validate the plate field.
    // If the plate field is empty, set an error message and exit early.
    if (!plate) return setError('Choose a car for this reservation.');
    const when = new Date(arrival); // Convert the arrival string to a Date object.
    // Validate the arrival time.
    // If the arrival time is empty or invalid, set an error message and exit early.
    if (!arrival || Number.isNaN(when.getTime())) return setError('Choose an arrival time.');
    setError(''); // Clear any previous error messages.
    setBusy(true); // Set the busy state to true while the form is being submitted.
    try {
      // Attempt to make the reservation.
      // Call the onReserve function with the reservation details.
      await onReserve({ plate, reservedFor: when.toISOString(), hours });
      onClose(); // Close the dialog after successful reservation.
    } catch (err) {
      setError(err.message); // Set the error message if the reservation fails.
      setBusy(false); // Set the busy state to false after the reservation attempt.
    }
  }

  // Render the reservation dialog.
  return (
    <dialog
      ref={dialogRef}
      className="auth-modal reserve-modal"
      aria-labelledby="reserve-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {open && (
        <form className="auth-body" onSubmit={handleSubmit} noValidate>
          <div className="auth-head">
            <h2 id="reserve-title" className="auth-title">
              Reserve <span className="mono">{spotCode}</span>
            </h2>
            <button type="button" className="close-btn" aria-label="Close" onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          {cars.length === 0 ? (
            <div className="reserve-empty">
              <p>Add a car to your account before reserving. You'll pick it here.</p>
              <button type="button" className="btn-primary btn-pad" onClick={onAddCar}>
                Add a car
              </button>
            </div>
          ) : freeCars.length === 0 ? (
            <div className="reserve-empty">
              <p>Each car can hold one spot, and all your cars are already parked or reserved.</p>
              <button type="button" className="btn-outline btn-pad" onClick={onAddCar}>
                Add another car
              </button>
            </div>
          ) : (
            <>
              <label className="form-field">
                <span>Car</span>
                <select value={plate} onChange={(e) => setPlate(e.target.value)}>
                  {cars.map((c) => (
                    <option key={c.id} value={c.plate} disabled={Boolean(c.status)}>
                      {c.plate}
                      {c.status ? ` · ${c.status} ${c.spot}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-grid reserve-grid">
                <label className="form-field">
                  <span>Arrival time</span>
                  <input type="datetime-local" value={arrival} min={min} max={max} step={300} onChange={(e) => setArrival(e.target.value)} />
                </label>
                <label className="form-field">
                  <span>Length of stay</span>
                  <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
                    {hourOptions.map((h) => (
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
                {rate != null && (
                  <div className="muted small">
                    {formatHours(hours)} × {money(Math.round(rate * 100))}/h
                  </div>
                )}
              </div>
              <p className="muted small reserve-policy">
                You can reserve up to {rules.maxHoursAhead === 1 ? '1 hour' : `${rules.maxHoursAhead} hours`} ahead. The
                spot is held for you from now and the fee is added to your account as pending. It's processed when you check
                in, which is also when the parking clock starts. If you don't check in within {rules.graceMinutes} minutes of
                your arrival time, the spot is released and the full fee is processed.
              </p>

              {error && (
                <div className="field-error" role="alert">
                  {error}
                </div>
              )}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Reserving…' : costCents != null ? `Reserve for ${money(costCents)}` : 'Reserve'}
              </button>
            </>
          )}
        </form>
      )}
    </dialog>
  );
}
