/**
 * Desktop footer component that displays lot details and reservation rules everyone parks under.
 * @param0 - The component props.
 * @param {string} param0.lotName - The name of the parking lot.
 * @param {string} param0.address - The address of the parking lot.
 * @param {Object} param0.rules - The reservation rules.
 * @param {number} param0.rules.maxHoursAhead - The maximum number of hours ahead a reservation can be made.
 * @param {number} param0.rules.maxHours - The maximum number of hours a reservation can last.
 * @param {number} param0.rules.graceMinutes - The grace period in minutes for checking in.
 * @returns {JSX.Element} The rendered footer component.
 */
export default function AppFooter({ lotName, address, rules }) {
  // Get the current year for the copyright notice.
  const year = new Date().getFullYear();

  // Format the maximum hours ahead as a human-readable string.
  const ahead = rules.maxHoursAhead === 1 ? '1 hour' : `${rules.maxHoursAhead} hours`;
  
  // Render the footer with lot details and reservation rules.
  return (
    <footer className="app-footer">
      <div className="footer-col">
        <div className="footer-brand">
          <span className="brand-mark footer-mark" aria-hidden="true">R</span>
          <span>RushHourParkingSystem</span>
        </div>
        <div className="muted small">© {year} RushHourParkingSystem. All rights reserved.</div>
      </div>
      {(lotName || address) && (
        <div className="footer-col">
          <div className="footer-title">{lotName || 'Our lot'}</div>
          {address && <div className="muted small">{address}</div>}
        </div>
      )}
      <div className="footer-col">
        <div className="footer-title">Reservations</div>
        <div className="muted small">
          Book up to {ahead} ahead, for 1–{rules.maxHours} hours. Check in within {rules.graceMinutes} minutes of your arrival time.
        </div>
      </div>
    </footer>
  );
}
