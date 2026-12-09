import { createContext, useContext, useEffect, useState } from 'react'; // React hooks and context for authentication
import { api } from './api.js'; // API client for making requests to the server

// Accounts live in the database. The server sets login cookie and
// decides each user's role; the browser only shows or hides pages based on it.

// Authentication context and provider for managing user login, signup, logout, and profile updates.
const AuthContext = createContext(null);

/**
 * @description
 * Check if the user is an admin.
 * 
 * @param {Object} user - The user object.
 * @returns {boolean} - True if the user is an admin, false otherwise.
 */
export function isAdmin(user) {
  return user?.role === 'Admin';
}

/**
 * @description
 * Check if the user is staff (admin or attendant).
 * Staff run the lot: admins and attendants.
 * Only admins manage users and lot settings.
 * 
 * @param {Object} user - The user object.
 * @returns {boolean} - True if the user is staff, false otherwise.
 */
export function isStaff(user) {
  return user?.role === 'Admin' || user?.role === 'Attendant';
}

/**
 * @description
 * Authentication provider component.
 * Manages user login, signup, logout, and profile updates.
 * 
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - The child elements to render within the provider.
 * @returns JSX.Element - The rendered authentication provider.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Fetch the current user on component mount.
  useEffect(() => {
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  /**
   * @description
   * Log in a user with email and password.
   * 
   * @param {string} email - The user's email.
   * @param {string} password - The user's password.
   * @param {boolean} remember - Whether to remember the user.
   * @returns {Promise<Object>} - The logged-in user object.
   */
  async function login(email, password, remember) {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, remember } });
    setUser(d.user);
    return d.user;
  }

  /**
   * @description
   * Sign up a new user with name, email, and password.
   * 
   * @param {string} name - The user's name.
   * @param {string} email - The user's email.
   * @param {string} password - The user's password.
   * @returns {Promise<Object>} - The signed-up user object.
   */
  async function signup(name, email, password) {
    const d = await api('/auth/signup', { method: 'POST', body: { name, email, password } });
    setUser(d.user);
    return d.user;
  }

  /**
   * @description
   * Log out the current user.
   * 
   * @returns {Promise<void>} - A promise that resolves when the user is logged out.
   */
  async function logout() {
    setUser(null);
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
  }

  /**
   * @description
   * Update the current user's profile.
   * 
   * @param {Object} changes - The changes to make to the user's profile.
   * @returns {Promise<void>} - A promise that resolves when the profile is updated.
   */
  async function updateProfile(changes) {
    const d = await api('/auth/me', { method: 'PATCH', body: changes });
    setUser(d.user);
  }

  /**
   * @description
   * Change the current user's password.
   * 
   * @param {string} current - The current password.
   * @param {string} next - The new password.
   * @returns {Promise<void>} - A promise that resolves when the password is changed.
   */
  async function changePassword(current, next) {
    await api('/auth/password', { method: 'POST', body: { current, next } });
  }

  // Render the authentication provider with the current user and available functions.
  return (
    <AuthContext.Provider value={{ user, ready, login, signup, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * @description
 * Custom hook to access the authentication context.
 * 
 * @returns {Object} - The authentication context containing the current user and available functions.
 */
export function useAuth() {
  return useContext(AuthContext);
}

/**
 * @description
 * Generate the initials for a user's name.
 * 
 * @param {string} name - The user's name.
 * @returns {string} - The initials of the user's name.
 */
export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}
