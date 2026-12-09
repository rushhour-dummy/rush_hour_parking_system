// Import the necessary hooks from React.
import { useEffect, useId, useRef } from 'react';

/**
 * @description
 * A modal component built on the native <dialog> element.
 * In other words, a pop-up window built on <dialog>,
 * which handles focus and the Escape key.
 * 
 * Handles focus management and closes on Escape,
 * the × button, or a click on the dimmed background.
 *
 * @param {Object} props - The component props.
 * @param {boolean} props.open - Whether the modal is open.
 * @param {string} props.title - The title of the modal.
 * @param {Function} props.onClose - Callback to close the modal.
 * @param {JSX.Element} props.children - The content of the modal.
 * @param {boolean} [props.wide=false] - Whether the modal should be wide.
 * @returns {JSX.Element} The rendered modal component.
 */
export default function Modal({ open, title, onClose, children, wide = false }) {
  const ref = useRef(null); // Reference to the <dialog> element.
  const titleId = useId(); // Unique ID for the modal title.
  // Effect to handle opening and closing the modal based on the `open` prop.
  useEffect(() => {
    const d = ref.current; // Get the <dialog> element.
    // If the dialog element is not found, exit early.
    if (!d) return;
    // If the modal should be open and the dialog is not open, show the modal.
    if (open && !d.open) d.showModal(); // Show the modal if it should be open.
    if (!open && d.open) d.close(); // Close the modal if it should not be open.
  }, [open]);

  // Render the modal component.
  return (
    <dialog
      ref={ref}
      className={`auth-modal${wide ? ' modal-wide' : ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="auth-body">
          <div className="auth-head">
            <h2 id={titleId} className="auth-title">
              {title}
            </h2>
            <button type="button" className="close-btn" aria-label="Close" onClick={onClose}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
