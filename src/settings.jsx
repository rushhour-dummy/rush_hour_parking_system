import { createContext, useContext, useEffect, useState } from 'react';
import { load, save } from './storage.js';

const SettingsContext = createContext(null);
const KEY = 'parkspot.settings';

export const DEFAULT_SETTINGS = {
  // Lot name, address and hourly rate aren't here: they're lot-wide, saved in the
  // database, and only admins can change them (Settings → Parking lot).
  defaultLevel: 'L1',
  theme: 'classic',
  timeFormat: '24h',
  notifyReservations: true,
  notifyLotFull: true,
  notifyEmailSummary: false,
};

// Colour themes. Each one's palette lives in styles.css under html[data-theme='…'].
// The preview colours here only draw the little sample cards on the Settings page.
export const THEMES = [
  { id: 'classic', name: 'Classic', preview: { nav: '#16191d', ground: '#eef0ec', surface: '#ffffff', ink: '#16191d', accent: '#1f4fa8', free: '#dcebdd', res: '#fbe3b2' } },
  { id: 'dark', name: 'Dark', preview: { nav: '#0b0d10', ground: '#121417', surface: '#1c1f24', ink: '#e9ebee', accent: '#3d74e0', free: '#1d3a27', res: '#45350f' } },
  { id: 'ocean', name: 'Ocean', preview: { nav: '#0d3340', ground: '#e4eef2', surface: '#ffffff', ink: '#0f2530', accent: '#0a6c86', free: '#d4efe4', res: '#fde4b8' } },
  { id: 'contrast', name: 'High contrast', preview: { nav: '#000000', ground: '#ffffff', surface: '#ffffff', ink: '#000000', accent: '#0038b8', free: '#ffffff', res: '#ffe08a' } },
  { id: 'system', name: 'Match my device', hint: 'Classic or Dark, following your device' },
];
const THEME_IDS = THEMES.map((t) => t.id);

// 'system' follows the device's light/dark setting.
export function resolveTheme(theme) {
  if (theme === 'system') {
    const dark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return dark ? 'dark' : 'classic';
  }
  return THEME_IDS.includes(theme) ? theme : 'classic';
}

function applyTheme(theme) {
  const resolved = resolveTheme(theme);
  const root = document.documentElement;
  if (resolved === 'classic') delete root.dataset.theme;
  else root.dataset.theme = resolved;
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => load(KEY, DEFAULT_SETTINGS));

  // Apply the theme, and keep following the device while "Match my device" is picked.
  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [settings.theme]);

  function updateSettings(changes) {
    const next = { ...settings, ...changes };
    setSettings(next);
    save(KEY, next);
  }

  function resetSettings() {
    setSettings(DEFAULT_SETTINGS);
    save(KEY, null);
  }

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
