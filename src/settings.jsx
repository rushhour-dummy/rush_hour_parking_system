import { createContext, useContext, useState } from 'react'; // React context and state management.
import { load, save } from './storage.js'; // Local storage utilities for persisting settings.

const SettingsContext = createContext(null); // Context for managing application settings.
const KEY = 'parkspot.settings'; // Key used for storing settings in local storage.

// Default settings for the application, including lot name, address, hourly rate, and notification preferences.
export const DEFAULT_SETTINGS = {
  // Lot name, address and hourly rate aren't here: they're lot-wide, saved in the
  // database, and only admins can change them (Settings → Parking lot).
  defaultLevel: 'L1',
  timeFormat: '24h',
  notifyReservations: true,
  notifyLotFull: true,
  notifyEmailSummary: false,
};

/**
 * @description
 * Provides the settings context to the application,
 * managing the state and persistence of settings.
 * 
 * @param {Object} props - The component props.
 * @param {React.ReactNode} props.children - The child components.
 * @returns {JSX.Element} The settings context provider.
 */
export function SettingsProvider({ children }) {
  // Initializes the settings state from local storage or with default settings.
  const [settings, setSettings] = useState(() => load(KEY, DEFAULT_SETTINGS));
  
  /**
   * @description
   * Updates the settings with the provided changes and persists them to local storage.
   * 
   * @param {Object} changes - The changes to apply to the settings.
   */
  function updateSettings(changes) {
    const next = { ...settings, ...changes };
    setSettings(next);
    save(KEY, next);
  }

  /**
   * @description
   * Resets the settings to their default values and clears the stored settings.
   */
  function resetSettings() {
    setSettings(DEFAULT_SETTINGS);
    save(KEY, null);
  }

  // Renders the settings context provider, making the settings and related functions available to the child components.
  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * @description
 * Custom hook to access the settings context,
 * providing the current settings and functions to update or reset them.
 * 
 * @returns {Object} The settings context value.
 * @example
 * const settings = useSettings();
 * console.log(settings.settings);
 */
export function useSettings() {
  return useContext(SettingsContext);
}
