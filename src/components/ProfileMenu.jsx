// Import the necessary React hooks for managing state and side effects.
import { useEffect, useRef, useState } from 'react';
// Import the authentication context and utility functions.
import { initials, useAuth } from '../auth.jsx';

/**
 * @description
 * A profile menu component that displays the user's avatar and name.
 * If the user is not signed in, it shows sign-in and sign-up buttons.
 * 
 * @param {Object} props - The component props.
 * @param {Function} props.onNavigate - The callback function to navigate to different views.
 * @param {Function} props.onOpenAuth - The callback function to open the authentication modal.
 * @param {string} props.variant - The theme variant ('light' or 'dark').
 * @returns {JSX.Element} The profile menu component.
 */
export default function ProfileMenu({ onNavigate, onOpenAuth, variant = 'light' }) {
  // Get the current user from the authentication context.
  const { user } = useAuth();

  // If the user is not signed in, display the sign-in and sign-up buttons.
  // Signed out: show sign-in / sign-up buttons instead of the avatar menu.
  if (!user) {
    // Render the sign-in and sign-up buttons for users who are not signed in.
    return (
      <div className={`auth-actions ${variant === 'dark' ? 'auth-actions-dark' : ''}`}>
        <button type="button" className="btn-text" onClick={() => onOpenAuth('signin')}>Sign in</button>
        <button type="button" className="btn-primary btn-pad only-desktop" onClick={() => onOpenAuth('signup')}>Sign up</button>
      </div>
    );
  }

  // If the user is signed in, display the account menu.
  return <AccountMenu onNavigate={onNavigate} variant={variant} />;
}

/**
 * @description
 * The account menu component that displays the user's profile options.
 * It includes the user's avatar, name, email, and role,
 * along with navigation and logout options.
 * 
 * @param {Object} props - The component props.
 * @param {Function} props.onNavigate - The callback function to navigate to different views.
 * @param {string} props.variant - The theme variant ('light' or 'dark').
 * @returns {JSX.Element} The account menu component.
 */
function AccountMenu({ onNavigate, variant }) {
  // Get the current user and logout function from the authentication context.
  const { user, logout } = useAuth(); 
  // State for managing the open/closed status of the account menu.
  const [open, setOpen] = useState(false);
  // Refs for the wrapper and button elements to handle outside clicks and focus management.
  const wrapRef = useRef(null);
  // Ref for the button element to manage focus when the menu is closed.
  const buttonRef = useRef(null);

  // Effect to handle outside clicks and key presses to close the account menu.
  useEffect(() => {
    // If the menu is not open, do not attach event listeners.
    if (!open) return;
    // Define the event handlers for outside clicks and key presses.
    function onDown(e) {
      // Check if the click occurred outside the wrapper element.
      // If the click occurred outside the wrapper element, close the menu.
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    // Handle key presses to close the menu when the Escape key is pressed.
    function onKey(e) {
      // Check if the pressed key is the Escape key.
      // If the pressed key is the Escape key, close the menu and return focus to the button.
      if (e.key === 'Escape') {
        setOpen(false); // Close the menu when the Escape key is pressed.
        buttonRef.current?.focus(); // Return focus to the button when the menu is closed.
      }
    }
    // Attach the event listeners for outside clicks and key presses.
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // Clean up the event listeners when the component unmounts or when the menu is closed.
    return () => {
      // Remove the event listeners for outside clicks and key presses.
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Navigate to a different view and close the menu.
  function go(view) {
    setOpen(false); // Close the menu before navigating.
    onNavigate(view); // Navigate to the specified view.
  }

  // Render the profile menu component.
  return (
    <div className={`profile ${variant === 'dark' ? 'profile-dark' : ''}`} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="profile-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
        <span className="profile-name only-desktop">{user.name}</span>
        <svg className="only-desktop" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="profile-menu" role="menu">
          <div className="profile-menu-head">
            <span className="avatar avatar-lg" aria-hidden="true">{initials(user.name)}</span>
            <div style={{ minWidth: 0 }}>
              <div className="profile-menu-name">{user.name}</div>
              <div className="profile-menu-email">{user.email}</div>
              <div className="profile-menu-role">{user.role}</div>
            </div>
          </div>
          <button type="button" role="menuitem" className="menu-item" onClick={() => go('profile')}>
            Profile
          </button>
          <button type="button" role="menuitem" className="menu-item" onClick={() => go('settings')}>
            Settings
          </button>
          <div className="menu-sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="menu-item menu-item-danger"
            onClick={() => {
              setOpen(false);
              logout();
              onNavigate('dashboard');
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
