import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, setSignedOutHandler } from './api.js';
import Modal from './components/Modal.jsx';

// Accounts live in the database. The server sets login cookie and
// decides each user's role; the browser only shows or hides pages based on it.

const AuthContext = createContext(null);

export function isAdmin(user) {
  return user?.role === 'Admin';
}

// Staff run the lot: admins and attendants. Only admins manage users and lot settings.
export function isStaff(user) {
  return user?.role === 'Admin' || user?.role === 'Attendant';
}

// ---- Inactivity sign-out ----------------------------------------------------
// After `idleMinutes` (15 by default, set on the server) with no mouse, keyboard,
// touch or scrolling in any open tab, the person is signed out and asked to sign
// in again. A warning with a countdown shows for the last minute. The server
// enforces the same limit on its side, so a closed laptop is signed out too.
const ACTIVITY_KEY = 'rushhour:lastActivity'; // shared by every open tab
const SIGNOUT_KEY = 'rushhour:signedOut';
const WARN_MS = 60 * 1000;
const PING_EVERY_MS = 60 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'];

const readStore = (key) => {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
};
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* storage blocked: this tab still tracks its own activity */
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState(15);
  const [signedOutNote, setSignedOutNote] = useState(null); // why the person was signed out, shown on the sign-in pop-up
  const [warnLeft, setWarnLeft] = useState(null); // seconds left while the warning shows
  const lastActive = useRef(Date.now());
  const lastPing = useRef(Date.now());

  useEffect(() => {
    api('/auth/me')
      .then((d) => {
        setUser(d.user);
        if (d.idleMinutes) setIdleMinutes(d.idleMinutes);
        if (d.signedOut) setSignedOutNote(d.signedOut);
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  // Signs out here and in every other open tab.
  const endSignIn = useCallback((note) => {
    setUser(null);
    setWarnLeft(null);
    setSignedOutNote(note);
    writeStore(SIGNOUT_KEY, Date.now());
    api('/auth/logout', { method: 'POST' }).catch(() => {});
  }, []);

  const markActive = useCallback((pingNow = false) => {
    const now = Date.now();
    lastActive.current = now;
    writeStore(ACTIVITY_KEY, now);
    setWarnLeft(null);
    // Tell the server now and then, so its own idle limit stays in step.
    if (pingNow || now - lastPing.current > PING_EVERY_MS) {
      lastPing.current = now;
      api('/auth/ping', { method: 'POST' }).catch(() => {});
    }
  }, []);

  // A request the server refused because the sign-in ended (e.g. the computer slept).
  useEffect(() => {
    setSignedOutHandler((message) => {
      setUser((u) => {
        if (u) {
          setWarnLeft(null);
          setSignedOutNote(message && /inactivity/i.test(message) ? message : 'Your sign-in ended. Please sign in again.');
        }
        return null;
      });
    });
    return () => setSignedOutHandler(null);
  }, []);

  // Watch for activity and count down while signed in.
  useEffect(() => {
    if (!user) return undefined;
    markActive();
    let lastEvent = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastEvent < 2000) return; // pointermove fires constantly
      lastEvent = now;
      markActive();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const limit = idleMinutes * 60 * 1000;
    const tick = setInterval(() => {
      const last = Math.max(lastActive.current, readStore(ACTIVITY_KEY));
      lastActive.current = last;
      const idle = Date.now() - last;
      if (idle >= limit) endSignIn(`You were signed out after ${idleMinutes} minutes of inactivity. Sign in again to continue.`);
      else if (idle >= limit - WARN_MS) setWarnLeft(Math.ceil((limit - idle) / 1000));
      else setWarnLeft(null);
    }, 1000);
    // Another tab signed out (inactivity or Sign out): follow it.
    const onStorage = (e) => {
      if (e.key === SIGNOUT_KEY) {
        setUser(null);
        setWarnLeft(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      window.removeEventListener('storage', onStorage);
      clearInterval(tick);
    };
  }, [user?.id, idleMinutes, markActive, endSignIn]); // eslint-disable-line react-hooks/exhaustive-deps

  async function login(email, password, remember) {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, remember } });
    lastActive.current = Date.now();
    writeStore(ACTIVITY_KEY, lastActive.current);
    setSignedOutNote(null);
    setUser(d.user);
    return d.user;
  }

  async function signup(name, email, password) {
    const d = await api('/auth/signup', { method: 'POST', body: { name, email, password } });
    lastActive.current = Date.now();
    writeStore(ACTIVITY_KEY, lastActive.current);
    setSignedOutNote(null);
    setUser(d.user);
    return d.user;
  }

  async function logout() {
    setUser(null);
    setWarnLeft(null);
    writeStore(SIGNOUT_KEY, Date.now()); // other open tabs sign out too
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
  }

  async function updateProfile(changes) {
    const d = await api('/auth/me', { method: 'PATCH', body: changes });
    setUser(d.user);
  }

  // Profile picture: a data URL (already cropped and shrunk by the page), or remove it.
  async function uploadAvatar(dataUrl) {
    const d = await api('/auth/me/avatar', { method: 'PUT', body: { image: dataUrl } });
    setUser(d.user);
  }
  async function removeAvatar() {
    const d = await api('/auth/me/avatar', { method: 'DELETE' });
    setUser(d.user);
  }

  async function changePassword(current, next) {
    await api('/auth/password', { method: 'POST', body: { current, next } });
  }

  return (
    <AuthContext.Provider
      value={{ user, ready, login, signup, logout, updateProfile, uploadAvatar, removeAvatar, changePassword, signedOutNote, clearSignedOutNote: () => setSignedOutNote(null) }}
    >
      {children}
      <Modal open={warnLeft != null && Boolean(user)} title="Still there?" onClose={() => markActive(true)}>
        <p style={{ margin: 0 }} role="timer" aria-live="polite">
          You'll be signed out in <strong>{warnLeft ?? 0} seconds</strong> because there's been no activity for a while.
        </p>
        <div className="confirm-actions">
          <button type="button" className="btn-primary btn-pad" onClick={() => markActive(true)}>
            Stay signed in
          </button>
          <button type="button" className="btn-outline btn-pad" onClick={() => endSignIn(null)}>
            Sign out now
          </button>
        </div>
      </Modal>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}
