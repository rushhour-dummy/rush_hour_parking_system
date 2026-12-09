// Import the React hook for managing state.
import { useState } from 'react';
// Import the status labels for the spot.
import { STATUS_LABEL } from '../data.js';
// Import the parking utility functions for formatting and calculations.
import { checkoutNote, formatHours, money } from '../parking.jsx';
// Import the ConfirmModal component for handling check-out confirmation.
import ConfirmModal from './ConfirmModal.jsx';

/**
 * @description
 * SpotDetail component for displaying the details of a selected parking spot.
 * Handles reservation, cancellation, and check-out actions.
 * 
 * Rules:
 * - Anyone can reserve a free spot.
 * - Only the person whose car is parked or reserved can cancel or check out.
 * 
 * @param {Object} props - The component props.
 * @param {Object} props.spot - The selected parking spot.
 * @param {string} props.id - The ID of the spot.
 * @param {Function} props.onReserve - The callback function for reserving the spot.
 * @param {Function} props.onRelease - The callback function for releasing the spot.
 * @returns {JSX.Element} The rendered spot detail component.
 */
export default function SpotDetail({ spot, id, onReserve, onRelease }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false); // check-out
  const [cancelling, setCancelling] = useState(false); // cancel reservation
  const status = spot?.status ?? 'free';
  const mine = Boolean(spot?.mine);

  /**
   * Runs an action with error handling and busy state management.
   * Handles the busy state and error messages during the action.
   * 
   * @param {Function} action - The async action to run.
   * @returns {Promise<void>} A promise that resolves when the action completes or fails.
   */
  async function run(action) {
    setError(''); // Clear any previous errors before running the action.
    setBusy(true); // Indicate that an action is in progress.
    try {
      // Attempt to execute the action.
      await action();
    } catch (err) {
      setError(err.message); // Set the error message if the action fails.
    } finally {
      setBusy(false); // Clear the busy state after the action completes or fails.
    }
  }

  // Determine the detail message based on the spot's status and ownership.
  let detail;
  // If the spot is free, show a message indicating it can be reserved.
  if (status === 'free') detail = <>Open now. Reserve it to hold it for one of your cars.</>;
  // Else if the spot is reserved and belongs to the current user,
  // show detailed reservation information.
  else if (status === 'reserved' && mine) {
    detail = (
      <>
        Held for <span className="mono">{spot.plate}</span>
        {spot.reservedFor && (
          <>
            , arriving {spot.reservedFor}
            {spot.reservedHours ? ` for ${formatHours(spot.reservedHours)}` : ''}.
          </>
        )}
        {spot.holdUntil && (
          <span className="detail-warning">
            Check in by {spot.holdUntil}, or the spot is released and you're charged{' '}
            {money(spot.reservedAmountCents)}.
          </span>
        )}
      </>
    );
    // End of the detailed reservation information for the current user's reserved spot.
  } else if (status === 'reserved') detail = <>Held for another driver's reservation.</>;
  // Else if the spot is occupied and belongs to the current user,
  // show information about the parked car.
  else if (mine) {
    detail = (
      <>
        Your car <span className="mono">{spot.plate}</span> has been parked here since {spot.since}.
      </>
    );
  } else detail = <>Occupied.</>;

  // Render the spot detail section with the appropriate messages and action buttons.
  return (
    <section className="card detail" aria-label="Selected spot" aria-live="polite">
      <div className="muted small">Selected spot</div>
      <div className="detail-head">
        <div className="detail-id">{id}</div>
        <div className={`badge badge-${status}`}>{mine ? `${STATUS_LABEL[status]} · yours` : STATUS_LABEL[status]}</div>
      </div>
      <div className="muted detail-text">{detail}</div>
      {status === 'free' && (
        <button type="button" className="btn-primary" onClick={onReserve}>
          Reserve this spot
        </button>
      )}
      {status === 'reserved' && mine &&
        (cancelling ? (
          <div className="confirm-box" role="group" aria-label="Confirm cancellation">
            <span>
              Cancel the reservation for <span className="mono">{spot.plate}</span> at {id}?
            </span>
            {spot.reservedAmountCents > 0 && (
              <span className="muted small">The pending {money(spot.reservedAmountCents)} fee is cancelled and the spot opens up for others.</span>
            )}
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-danger btn-pad"
                disabled={busy}
                onClick={() => run(onRelease).then(() => setCancelling(false))}
              >
                Yes, cancel it
              </button>
              <button type="button" className="btn-outline btn-pad" disabled={busy} onClick={() => setCancelling(false)}>
                Keep reservation
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-outline" disabled={busy} onClick={() => setCancelling(true)}>
            Cancel reservation
          </button>
        ))}
      {status === 'occupied' && mine && (
        <button type="button" className="btn-danger" disabled={busy} onClick={() => setConfirming(true)}>
          Check out
        </button>
      )}
      <ConfirmModal
        open={confirming && status === 'occupied' && mine}
        title="Check out?"
        confirmLabel="Yes, check out"
        cancelLabel="Keep parked"
        danger
        onClose={() => setConfirming(false)}
        onConfirm={onRelease}
      >
        <p style={{ margin: 0 }}>
          Check out <span className="mono">{spot?.plate}</span> from <span className="mono">{id}</span>? The spot becomes open.
        </p>
        {checkoutNote(spot) && (
          <div className="detail-warning" style={{ marginTop: 0 }}>
            {checkoutNote(spot)}
          </div>
        )}
      </ConfirmModal>
      {error && (
        <div className="field-error" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
