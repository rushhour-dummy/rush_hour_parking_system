// Import the useState hook from React.
import { useState } from 'react';
// Import the ProfileMenu component.
import ProfileMenu from './ProfileMenu.jsx';

/**
 * @description
 * A component for the mobile header of the RushHourParkingSystem application.
 * Renders the mobile header with the brand, navigation menu, profile menu, and car bar.
 * 
 * @param {Object} props - The component props.
 * @param {Array} props.items - The navigation items.
 * @param {string} props.active - The active navigation item.
 * @param {Function} props.onNavigate - Callback for navigation.
 * @param {Function} props.onOpenView - Callback to open a view.
 * @param {Function} props.onOpenAuth - Callback to open authentication.
 * @param {Function} props.onHome - Callback to navigate to the home page.
 * @param {string} props.badge - The role badge.
 * @param {JSX.Element} props.carBar - The car bar component.
 * @returns {JSX.Element} The rendered mobile header component.
 */
export default function MobileHeader({ items, active, onNavigate, onOpenView, onOpenAuth, onHome, badge, carBar }) {
  // Track whether the mobile menu is open.
  const [open, setOpen] = useState(false);
  // Determine if there are any navigation items.
  const hasNav = items.length > 0; // guests get no navigation menu
  // Determine if the mobile menu should be open.
  const menuOpen = open && hasNav;

  // Render the mobile header with the brand, navigation menu, profile menu, and car bar.
  return (
    <div className="mobile-header">
      <div className="mobile-bar">
        {hasNav && (
          <button
            type="button"
            className="icon-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        )}
        <div className="brand">
          <button
            type="button"
            className="brand brand-btn"
            aria-label="RushHourParkingSystem home"
            onClick={() => {
              setOpen(false);
              onHome();
            }}
          >
            <span className="brand-mark brand-mark-sm" aria-hidden="true">R</span>
            <span className="brand-name">RushHourParkingSystem</span>
          </button>
          {badge && <span className="role-badge">{badge}</span>}
        </div>
        <ProfileMenu
          variant="dark"
          onOpenAuth={(mode) => {
            setOpen(false);
            onOpenAuth(mode);
          }}
          onNavigate={(view) => {
            setOpen(false);
            onOpenView(view);
          }}
        />
      </div>
      {carBar && <div className="mobile-carbar">{carBar}</div>}

      {menuOpen && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Main">
          {items.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`nav-link${active === item.label ? ' is-active' : ''}`}
              aria-current={active === item.label ? 'page' : undefined}
              onClick={() => {
                onNavigate(item);
                setOpen(false);
              }}
            >
              {item.label}
              {item.count != null && <span className="nav-count">{item.count}</span>}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
