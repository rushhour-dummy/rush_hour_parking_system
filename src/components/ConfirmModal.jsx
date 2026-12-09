// Import the necessary hooks from React.
import { useEffect, useState } from 'react';
// Import the Modal component to render the confirmation pop-up.
import Modal from './Modal.jsx';

/**
 * @description
 * A modal component for confirming actions that may charge money or end a stay.
 *
 * A yes/no pop-up for actions that charge money or end a stay (add time, check out).
 * `onConfirm` may return a promise; its error is shown in the pop-up and
 * the pop-up stays open so the person can try again or cancel.
 * 
 * @param {boolean} open - Whether the modal is open.
 * @param {string} title - The title of the modal.
 * @param {string} confirmLabel - The label of the confirm button.
 * @param {string} cancelLabel - The label of the cancel button (default 'Cancel').
 * @param {boolean} danger - Whether the confirm button should be styled as danger.
 * @param {function} onConfirm - Called when the confirm button is clicked.
 * @param {function} onClose - Called when the modal is closed.
 * @param {React.ReactNode} children - The content of the modal.
 * @returns {JSX.Element} The rendered modal component.
 */
export default function ConfirmModal({ open, title, confirmLabel, cancelLabel = 'Cancel', danger = false, onConfirm, onClose, children }) {
  // Track whether the confirm action is in progress.
  const [busy, setBusy] = useState(false);
  // Track any error that occurs during the confirm action.
  const [error, setError] = useState('');

  // Reset the busy and error states when the modal is opened.
  useEffect(() => {
    // Check if the modal is open.
    if (open) {
      setBusy(false); // Reset the busy state when the modal is opened.
      setError(''); // Reset the error state when the modal is opened.
    }
  }, [open]);

  /**
   * @description
   * Handle the confirm action, updating the busy and error states accordingly.
   * If the confirm action is successful, the modal is closed.
   * If the confirm action fails, the error is displayed and the modal remains open.
   * 
   * @returns {Promise<void>} A promise that resolves when the confirm action is completed or fails.
   */
  async function confirm() {
    setBusy(true); // Indicate that the confirm action is in progress.
    setError(''); // Clear any previous error before starting the confirm action.
    
    // Attempt to perform the confirm action.
    try {
    // If the confirm action is successful, close the modal.
      await onConfirm();
      onClose(); // Close the modal after successful confirmation.
    } catch (err) {
      setError(err.message); // Display the error message if the confirm action fails.
    } finally {
      setBusy(false); // Indicate that the confirm action is no longer in progress.
    }
  }

  // Render the modal with the confirm and cancel buttons.
  return (
    <Modal open={open} title={title} onClose={() => !busy && onClose()}>
      {children}
      {error && (
        <div className="field-error" role="alert">
          {error}
        </div>
      )}
      <div className="confirm-actions">
        <button type="button" className={`${danger ? 'btn-danger' : 'btn-primary'} btn-pad`} disabled={busy} onClick={confirm}>
          {busy ? 'Working…' : confirmLabel}
        </button>
        <button type="button" className="btn-outline btn-pad" disabled={busy} onClick={onClose}>
          {cancelLabel}
        </button>
      </div>
    </Modal>
  );
}
