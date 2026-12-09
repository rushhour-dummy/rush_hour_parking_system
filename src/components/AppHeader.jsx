// import the ProfileMenu component for the user profile dropdown in the header.
import ProfileMenu from './ProfileMenu.jsx';

/**
 * @description
 * Desktop header: logo (back to the landing page), lot name,
 * the car picker with the profile menu.
 * Check in / Check out (customers and guests), and the profile menu.
 * This component is responsible for rendering the header section of the application.
 * 
 * Note: Phones use MobileHeader instead.
 *
 * @param {Object} props - The component props.
 * @param {Function} props.onHome - Callback for the home button.
 * @param {string} [props.badge] - Optional role badge.
 * @param {string} [props.lotName] - Optional lot name.
 * @param {Function} props.onNavigate - Callback for navigation.
 * @param {Function} props.onOpenAuth - Callback to open authentication.
 * @param {React.ReactNode} [props.carBar] - Optional car picker component.
 * @returns {JSX.Element} The rendered header component.
 */
export default function AppHeader({ onHome, badge, lotName, onNavigate, onOpenAuth, carBar }) {
  // Render the desktop header.
  return (
    <header className="app-header">
      <div className="app-header-left">
        <button type="button" className="brand brand-btn header-brand" onClick={onHome} aria-label="RushHourParkingSystem home">
          <span className="brand-mark brand-mark-sm" aria-hidden="true">R</span>
          <span className="brand-name">RushHourParkingSystem</span>
        </button>
        {badge && <span className="role-badge">{badge}</span>}
        {lotName && <span className="header-lot">{lotName}</span>}
      </div>
      <div className="app-header-right">
        {carBar}
        <ProfileMenu onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
      </div>
    </header>
  );
}
