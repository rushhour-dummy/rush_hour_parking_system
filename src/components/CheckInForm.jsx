// Import React hooks for state and effect management.
import { useEffect, useState } from 'react';
// Import utility functions for parking-related calculations and formatting.
import { checkoutNote, formatHours, money } from '../parking.jsx';
// Import the Modal component for confirmation dialogs.
import Modal from './Modal.jsx';

/**
 * @description
 * Check-in form component.
 * 
 * Handles checking a car in or out, with confirmation steps.
 * This checks one of your cars in or out. The button follows the chosen car:
 * - "Check in" for a car that isn't parked,
 * - "Check out" once it is.
 * Both ask for confirmation.
 * 
 * Guests see the form disabled; pressing the button opens the sign-in pop-up.
 * variant 'header': compact, in the top bar; messages pop up below it and fade.
 * Rules:
 * - Check-in needs a reservation: a car without one gets a notice to reserve a spot first.
 * - Check-out is allowed for a parked car.
 * 
 * @param {Object} props - The component props.
 * @param {boolean} props.signedIn - Indicates if the user is signed in.
 * @param {Array} props.cars - Array of car objects.
 * @param {Array} props.spots - Array of spot objects.
 * @param {string} props.levelName - Name of the current parking level.
 * @param {Function} props.onCheckIn - Callback to check a car in.
 * @param {Function} props.onCheckOut - Callback to check a car out.
 * @param {Function} props.onAddCar - Callback to add a new car.
 * @param {Function} props.onReserve - Callback to reserve a spot.
 * @param {'header'} [props.variant] - Variant for compact header display.
 * @returns {JSX.Element} The rendered check-in form component.
 */
export default function CheckInForm({ signedIn, cars, spots, levelName, onCheckIn, onCheckOut, onAddCar, onReserve, variant }) {
  const [plate, setPlate] = useState('');
  const [confirm, setConfirm] = useState(null); // 'in' | 'out'
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [needsSpot, setNeedsSpot] = useState(false); // no reserved spot for this car

  // Keep a valid car selected as the list changes: a reserved car first, then a free one.
  useEffect(() => {
    // If the current plate is not in the cars array, select a default car.
    // Prefer a reserved car, then a free car, then the first car in the array.
    // This ensures that the selected car is always valid and follows the priority rules.
    if (!cars.some((c) => c.plate === plate)) {
      const pick = cars.find((c) => c.status === 'reserved') ?? cars.find((c) => !c.status) ?? cars[0];
      setPlate(pick?.plate ?? ''); // Update the selected plate to the picked car's plate.
    }
  }, [cars]); // eslint-disable-line react-hooks/exhaustive-deps

  // In the header, the success message hides itself after a few seconds.
  useEffect(() => {
    // Check if there is a success message and if the variant is 'header'.
    // If so, hide the message after an indicated number of seconds.
    if (!done || variant !== 'header') return undefined;
    const t = setTimeout(() => setDone(''), 6000); // Hide the success message after 6 seconds.
    // Clean up the timeout when the component unmounts or when 'done' changes.
    return () => clearTimeout(t);
  }, [done, variant]);

  // Find the currently selected car and determine its status.
  const car = cars.find((c) => c.plate === plate);
  // Determine if the car is parked and get the spot for a given code.
  // 'parked' is true if the car's status is 'parked'.
  const parked = car?.status === 'parked';
  // 'spotOf' returns the spot object for a given spot code.
  const spotOf = (code) => spots.find((s) => s.id === code);

  /**
   * @description
   * Handles the form submission for checking in or out a car.
   * If the car is not parked and has no reserved spot, it prompts the user to reserve a spot first.
   * Otherwise, it sets the confirmation state to 'in' or 'out' based on the car's status.
   * This function is intended to be used as the form's onSubmit handler.
   * 
   * @param {Event} e - The form submission event.
   * @returns {void}
   */
  function handleSubmit(e) {
    e.preventDefault(); // Prevent the default form submission behavior.
    // If the user is not signed in, open the sign-in pop-up and stop further processing.
    if (!signedIn) return onCheckIn();
    // If no car is selected, show an error and stop further processing.
    if (!car) return setError('Add a car first.');
    setError(''); // Clear any previous errors.
    setDone(''); // Clear any previous success message.
    setNeedsSpot(false); // Reset the need for a spot.
    // If the car is not parked and has no reserved spot, prompt the user to reserve a spot first.
    if (!parked && car.status !== 'reserved') {
      setNeedsSpot(true); // Indicate that a spot is needed.
      // Show an error message prompting the user to reserve a spot first.
      return setError(`No spot selected for ${car.plate}. Reserve a spot first, then check in.`);
    } // End of the check for whether a spot is needed.
    setConfirm(parked ? 'out' : 'in'); // Set the confirmation state based on the car's status.
  }

  /**
   * @description
   * Handles the confirmation of the check-in or check-out action.
   * It sets the busy state, performs the appropriate action based on the confirmation state,
   * updates the done or error state, and finally clears the busy state.
   * 
   * @returns {Promise<void>}
   */
  async function confirmed() {
    setBusy(true); // Indicate that the action is in progress.
    // Attempt to perform the check-in or check-out action.
    try {
      // If the confirmation state is 'in', perform the check-in action.
      if (confirm === 'in') {
        const r = await onCheckIn(plate);
        setDone(
          r.chargedCents
            ? `${plate} checked in to ${r.spot}. ${money(r.chargedCents)} was processed for your reservation.`
            : `${plate} checked in to ${r.spot}.`
        );
        // Else, perform the check-out action.
      } else {
        const spot = car.spot; // Get the spot of the car to be checked out.
        await onCheckOut(spot); // Perform the check-out action for the specified spot.
        setDone(`${plate} checked out of ${spot}.`); // Update the done state with the check-out message.
      }
      setConfirm(null); // Clear the confirmation state after the action is completed.
    } catch (err) {
      setError(err.message); // e.g. no free spots on this level
      setConfirm(null); // Clear the confirmation state after an error occurs.
    } finally {
      setBusy(false); // Clear the busy state after the action is completed or an error occurs.
    }
  }

  // Generates a label for a car based on its status and spot.
  // Returns a string like "ABC123 · parked in A1" or "ABC123 · reserved A1" or "ABC123 · no spot reserved".
  const label = (c) =>
    c.status === 'parked' ? `${c.plate} · parked in ${c.spot}` : c.status === 'reserved' ? `${c.plate} · reserved ${c.spot}` : `${c.plate} · no spot reserved`;

  // What the confirmation says.
  let body = null;
  // Check if the confirmation state is 'in' and a car is selected.
  // If the confirmation state is 'in' and a car is selected, generate the confirmation body.
  if (confirm === 'in' && car) {
    // Get the reserved spot information for the car, if it is reserved.
    const reserved = car.status === 'reserved' ? spotOf(car.spot) : null;
    // Generate the confirmation body based on whether the car has a reserved spot or not.
    body = reserved ? (
      <>
        <p style={{ margin: 0 }}>
          Check in <span className="mono">{car.plate}</span> to its reserved spot <span className="mono">{car.spot}</span>?
        </p>
        <div className="reserve-summary">
          <div className="reserve-cost">
            <span>Payment processed now</span>
            <strong>{money(reserved.reservedAmountCents)}</strong>
          </div>
          {reserved.reservedHours && <div className="muted small">Your reserved {formatHours(reserved.reservedHours)}, starting now.</div>}
        </div>
      </>
    ) : (
      <>
        <p style={{ margin: 0 }}>
          Check in <span className="mono">{car.plate}</span> on {levelName}? It takes the first open spot.
        </p>
        <div className="reserve-summary">
          <div className="reserve-cost">
            <span>Payment processed now</span>
            <strong>{money(0)}</strong>
          </div>
          <div className="muted small">No reservation, so there's no fee to process at check-in.</div>
        </div>
      </>
    );
  }
  // Check if the confirmation state is 'out' and a car is selected.
  // If the confirmation state is 'out' and a car is selected, generate the confirmation body.
  if (confirm === 'out' && car) {
    const note = checkoutNote(spotOf(car.spot));
    body = (
      <>
        <p style={{ margin: 0 }}>
          Check out <span className="mono">{car.plate}</span> from <span className="mono">{car.spot}</span>? The spot becomes open.
        </p>
        {note && <div className="detail-warning" style={{ marginTop: 0 }}>{note}</div>}
      </>
    );
  }

  // Render the check-in form with the confirmation body and other elements.
  return (
    <form className={`checkin${variant === 'header' ? ' checkin-header' : ''}`} onSubmit={handleSubmit} noValidate aria-label="Check in or out">
      <div className="checkin-row">
        {signedIn && cars.length === 0 ? (
          <div className="checkin-empty">
            No cars saved yet.{' '}
            <button type="button" className="btn-inline" onClick={onAddCar}>
              Add a car
            </button>
          </div>
        ) : (
          <label className="field field-select">
            <span className="field-label">Car</span>
            <select
              value={plate}
              disabled={!signedIn}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'checkin-error' : undefined}
              onChange={(e) => {
                setPlate(e.target.value);
                setError('');
                setDone('');
                setNeedsSpot(false);
              }}
            >
              {!signedIn && <option value="">Sign in to check in</option>}
              {cars.map((c) => (
                <option key={c.id} value={c.plate}>
                  {label(c)}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="submit"
          className={`${parked ? 'btn-danger' : 'btn-primary'} checkin-btn`}
          disabled={busy || (signedIn && cars.length === 0)}
        >
          <span className="only-desktop">{parked ? 'Check out' : '+ Check in vehicle'}</span>
          <span className="only-mobile">{parked ? 'Check out' : 'Check in'}</span>
        </button>
      </div>
      {(error || done) && (
        <div className={variant === 'header' ? 'checkin-toast' : undefined}>
          {error && (
            <div id="checkin-error" className="field-error" role="alert">
              {error}
              {needsSpot && onReserve && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="btn-inline"
                    onClick={() => {
                      setError('');
                      setNeedsSpot(false);
                      onReserve();
                    }}
                  >
                    Reserve a spot
                  </button>
                </>
              )}
            </div>
          )}
          {done && (
            <div className="form-ok checkin-done" role="status">
              {done}
            </div>
          )}
          {variant === 'header' && (
            <button type="button" className="notice-close" aria-label="Dismiss" onClick={() => { setError(''); setDone(''); setNeedsSpot(false); }}>
              ×
            </button>
          )}
        </div>
      )}

      <Modal open={Boolean(confirm)} title={confirm === 'out' ? 'Check out?' : 'Check in?'} onClose={() => !busy && setConfirm(null)}>
        {body}
        <div className="confirm-actions">
          <button type="button" className={`${confirm === 'out' ? 'btn-danger' : 'btn-primary'} btn-pad`} disabled={busy} onClick={confirmed}>
            {busy ? 'Working…' : confirm === 'out' ? 'Yes, check out' : 'Yes, check in'}
          </button>
          <button type="button" className="btn-outline btn-pad" disabled={busy} onClick={() => setConfirm(null)}>
            Cancel
          </button>
        </div>
      </Modal>
    </form>
  );
}
