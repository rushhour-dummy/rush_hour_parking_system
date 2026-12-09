import { useEffect, useState } from 'react'; // React hooks for managing side effects and state.
import { useMediaQuery } from './useMediaQuery.js'; // Custom hook for media query detection.
import { AuthProvider, isAdmin, isStaff, useAuth } from './auth.jsx'; // Authentication context and hooks.
import { SettingsProvider } from './settings.jsx'; // Settings context provider.
import { ParkingProvider, useParkingStore } from './parking.jsx'; // Parking context provider and hook.
import AdminPage from './pages/AdminPage.jsx'; // Admin page component.
import UsersPage from './pages/UsersPage.jsx'; // Users page component.
import ActivitiesPage from './pages/ActivitiesPage.jsx'; // Activities page component.
import ManageLotPage from './pages/ManageLotPage.jsx'; // Manage lot page component.
import Sidebar from './components/Sidebar.jsx'; // Sidebar component.
import MobileHeader from './components/MobileHeader.jsx'; // Mobile header component.
import AppHeader from './components/AppHeader.jsx'; // Desktop header component.
import AppFooter from './components/AppFooter.jsx'; // Footer component.
import CheckInForm from './components/CheckInForm.jsx'; // Check-in form component.
import SummaryCards from './components/SummaryCards.jsx'; // Summary cards component.
import SpotGrid from './components/SpotGrid.jsx'; // Spot grid component.
import SpotDetail from './components/SpotDetail.jsx'; // Spot detail component.
import MapCard from './components/MapCard.jsx'; // Map card component.
import ActivityLog from './components/ActivityLog.jsx'; // Activity log component.
import AuthModal from './components/AuthModal.jsx'; // Authentication modal component.
import ReserveDialog from './components/ReserveDialog.jsx'; // Reserve dialog component.
import ProfilePage from './pages/ProfilePage.jsx'; // Profile page component.
import PaymentsPage from './pages/PaymentsPage.jsx'; // Payments page component.
import ReservationsPage from './pages/ReservationsPage.jsx'; // Reservations page component.
import SettingsPage from './pages/SettingsPage.jsx'; // Settings page component.

/**
 * Navigation items for the main application.
 * Each item represents a navigation link in the main application.
 * The `label` is the text displayed in the navigation.
 * The `view` is the view identifier used to switch between different pages.
 * The `href` is the anchor link for the navigation item.
 */
export const NAV_ITEMS = [
  { label: 'Overview', view: 'dashboard', href: '#overview' },
  { label: 'Spots', view: 'spots', href: '#spots' },
  { label: 'Reservations', view: 'reservations', href: '#reservations' },
  { label: 'Payments', view: 'payments', href: '#payments' },
  { label: 'Settings', view: 'settings', href: '#settings' },
];

/**
 * Navigation items for the admin page's spot lists in the left panel.
 * Each item represents a navigation link for the admin page.
 * The `key` is the identifier for the admin filter.
 * The `label` is the text displayed in the navigation.
 * The `href` is the anchor link for the navigation item.
 */
export const ADMIN_NAV = [
  { key: 'all', label: 'All spots', href: '#all-spots' },
  { key: 'open', label: 'Open spots', href: '#open-spots' },
  { key: 'reservations', label: 'Reservations', href: '#reservations' },
];

/**
 * @description
 * Main application component.
 * Wraps the application with authentication, settings, and parking providers.
 * 
 * @returns The main application component.
 */
export default function App() {
  // Render the main application with providers and the shell component.
  return (
    <AuthProvider>
      <SettingsProvider>
        <ParkingProvider>
          <Shell />
        </ParkingProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

/**
 * @description
 * Shell component for the main application.
 * Handles the layout and navigation for the application.
 * 
 * @returns The shell component.
 */
function Shell() {
  const { user, ready } = useAuth();
  const store = useParkingStore();
  const { totals, lotName, address, rules } = store;
  const mobile = useMediaQuery('(max-width: 820px)');
  const admin = isAdmin(user);
  const staff = isStaff(user); // admins and attendants
  // Guests and customers start on the dashboard; staff start on All spots.
  const [view, setView] = useState(staff ? 'admin' : 'dashboard');
  const [adminFilter, setAdminFilter] = useState('all');
  const [active, setActive] = useState(staff ? 'All spots' : 'Overview');
  const [auth, setAuth] = useState({ open: false, mode: 'signin', message: '' });

  // Send each kind of user to their home page whenever they sign in or out.
  const signedIn = Boolean(user);
  useEffect(() => {
    if (staff) {
      setView('admin');
      setAdminFilter('all');
      setActive('All spots');
    } else {
      setView('dashboard');
      setActive('Overview');
    }
  }, [signedIn, staff]);

  /**
   * @description
   * Opens the authentication modal with the specified mode and message.
   * 
   * @param {string} mode - The mode of the authentication modal (e.g., 'signin' or 'signup').
   * @param {string} message - The message to display in the authentication modal.
   * @returns None.
   */
  function openAuth(mode = 'signin', message = '') {
    setAuth({ open: true, mode, message });
  }

  /**
   * @description
   * Opens the admin view for the specified key.
   * 
   * @param {string} key - The key of the admin view to open.
   * @returns None.
   */
  function openAdmin(key) {
    const item = ADMIN_NAV.find((n) => n.key === key) ?? ADMIN_NAV[0];
    setView('admin');
    setAdminFilter(item.key);
    setActive(item.label);
    window.scrollTo(0, 0);
  }

  /**
   * @description
   * Opens the specified view for the user.
   * 
   * @param {string} next - The view to open.
   * @returns None.
   */
  function openView(next) {
    const names = { settings: 'Settings', profile: 'your profile', reservations: 'your reservations', payments: 'your payments' };
    if (next !== 'dashboard' && !user) {
      openAuth('signin', `Sign in to open ${names[next] ?? 'that page'}.`);
      return;
    }
    if (next === 'dashboard' && staff) return openAdmin('all');
    if (['users', 'activity', 'lot'].includes(next) && !admin) return; // admins only
    if (['reservations', 'payments', 'spots'].includes(next) && staff) return openAdmin('all'); // customer pages
    setView(next);
    setActive(
      { settings: 'Settings', dashboard: 'Overview', spots: 'Spots', users: 'Users', reservations: 'Reservations', payments: 'Payments', activity: 'Activities', lot: 'Manage Parking Lot' }[next] ?? ''
    );
    window.scrollTo(0, 0);
  }

  /**
   * @description
   * Navigates to the home page for the user.
   * 
   * The RushHourParkingSystem logo:
   * back to the main landing page (All spots for admins).
   * 
   * @returns None.
   */
  function goHome() {
    // Check if the user is staff, if so, open the admin view for 'all' spots.
    if (staff) return openAdmin('all');
    setView('dashboard');
    setActive('Overview');
    window.scrollTo(0, 0);
  }

  /**
   * @description
   * Navigates to the specified item's view or admin view.
   * 
   * @param {Object} item - The navigation item to navigate to.
   * @returns None.
   */
  function navigate(item) {
    // Check if the item has an admin key, if so, open the admin view.
    if (item.adminKey) return openAdmin(item.adminKey);
    // Otherwise, proceed to check the item's view.
    // Check if the item's view is not the dashboard, if so, open the specified view.
    if (item.view !== 'dashboard') return openView(item.view);
    setActive(item.label); // Set the active navigation item to the item's label.
    setView('dashboard');
    // e.g. Map: scroll to its section once the Overview is showing
    requestAnimationFrame(() => document.querySelector(item.href)?.scrollIntoView({ block: 'start' }));
  }

  /**
   * Counts for the admin navigation items.
   */
  const adminCounts = { all: totals.total, reservations: totals.reserved + totals.occupied, open: totals.free };
  const navItems = !user
    ? []
    : staff
      ? [
          ...ADMIN_NAV.map((n) => ({ label: n.label, href: n.href, adminKey: n.key, count: adminCounts[n.key] })),
          // Admins only: attendants don't see activity history, manage users or change the lot.
          ...(admin
            ? [
                { label: 'Manage Parking Lot', href: '#manage-lot', view: 'lot' },
                { label: 'Users', href: '#users', view: 'users' },
                { label: 'Activities', href: '#activities', view: 'activity' },
              ]
            : []),
        ]
      : NAV_ITEMS;
  const roleBadge = staff ? user.role : null;

  /**
   * @description
   * Wraps an action so that signed-out visitors get the sign-in pop-up instead.
   * 
   * @param {Function} action - The action to wrap.
   * @param {string} message - The message to display in the sign-in pop-up.
   * @returns Function - The wrapped action.
   */
  function requireAuth(action, message) {
    // Return a function that checks if the user is signed in before executing the action.
    return (...args) => {
      if (!user) {
        openAuth('signin', message);
        return undefined;
      }
      return action(...args);
    };
  }

  // The car picker with Check in / Check out lives in the header for signed-in
  // customers only (not guests or staff), so it's on every page. Only one copy is
  // rendered (desktop or phone).
  const carBar = !user || staff ? null : (
    <CheckInForm
      variant="header"
      signedIn
      cars={store.myVehicles}
      spots={store.allSpots}
      levelName={store.floors.find((f) => f.code === store.level)?.name ?? store.level}
      onCheckIn={store.checkIn}
      onCheckOut={store.releaseSpot}
      onAddCar={() => openView('settings')}
      onReserve={() => openView('spots')}
    />
  );

  // Wait until we know whether someone is signed in, so the wrong page never flashes.
  if (!ready) {
    return (
      <div className="splash" role="status">
        <div className="brand-mark">R</div>
        <span className="muted">Loading RushHourParkingSystem…</span>
      </div>
    );
  }

  // Render the main application layout.
  return (
    <div className="app">
      <ServerBanner />
      {/* Desktop gets a header and footer; phones get MobileHeader. */}
      <AppHeader onHome={goHome} badge={roleBadge} lotName={lotName} onNavigate={openView} onOpenAuth={openAuth} carBar={mobile ? null : carBar} />
      <MobileHeader items={navItems} active={active} onNavigate={navigate} onOpenView={openView} onOpenAuth={openAuth} onHome={goHome} badge={roleBadge} carBar={mobile ? carBar : null} />

      <div className={`app-body${user ? ' has-nav' : ''}`}>
      {/* Navigation is for signed-in users only; guests get the landing page. */}
      {user && <Sidebar items={navItems} active={active} onNavigate={navigate} />}
      <div className="content">
        <main id="overview" className="main">
          {view === 'dashboard' && <Dashboard page="overview" requireAuth={requireAuth} onOpenView={openView} />}
          {view === 'spots' && user && !staff && <Dashboard page="spots" requireAuth={requireAuth} onOpenView={openView} />}
          {/* Staff only (admins and attendants): customers never get a route to this page. */}
          {view === 'admin' && staff && <AdminPage key={adminFilter} filter={adminFilter} />}
          {view === 'profile' && user && <ProfilePage />}
          {view === 'settings' && user && <SettingsPage />}
          {view === 'users' && admin && <UsersPage />}
          {view === 'activity' && admin && <ActivitiesPage />}
          {view === 'lot' && admin && <ManageLotPage />}
          {view === 'reservations' && user && !staff && <ReservationsPage onOpenView={openView} />}
          {view === 'payments' && user && !staff && <PaymentsPage />}
        </main>
      </div>
      </div>
      <AppFooter lotName={lotName} address={address} rules={rules} />

      <AuthModal
        open={auth.open}
        mode={auth.mode}
        message={auth.message}
        onModeChange={(mode) => setAuth((a) => ({ ...a, mode, message: '' }))}
        onClose={() => setAuth((a) => ({ ...a, open: false }))}
      />
    </div>
  );
}

/**
 * Dashboard component for customers and guests.
 * Customers' Overview and Spots pages. Overview: check-in, counts, map, activity.
 * Spots: the spot map with the selected spot (reserve, cancel, check out).
 * Guests have no left panel, so their landing page shows both.
 * 
 * @param {Object} props - Component props.
 * @param {string} props.page - The current page ('overview' or 'spots').
 * @param {Function} props.requireAuth - Function to wrap actions with authentication.
 * @param {Function} props.onOpenView - Function to open different views.
 * @returns JSX.Element - The rendered dashboard.
 */
function Dashboard({ page, requireAuth, onOpenView }) {
  const { user } = useAuth();
  const raw = useParkingStore();
  const [reserving, setReserving] = useState(null); // spot code while the reserve pop-up is open
  const release = requireAuth(raw.release, 'Sign in to check out vehicles.');
  const openReserve = requireAuth(() => setReserving(raw.selected), 'Sign in to reserve spots.');
  const addCar = () => {
    setReserving(null);
    onOpenView('settings');
  };
  const showOverview = !user || page === 'overview';
  const showSpots = !user || page === 'spots';

  // Render the dashboard based on the current page and user authentication status.
  return (
    <>
      <header className="page-header">
        <div>
          {(raw.lotName || raw.address) && (
            <div className="muted">{[raw.lotName, raw.address].filter(Boolean).join(' · ')}</div>
          )}
          <h1>{showOverview ? 'Parking overview' : 'Spots'}</h1>
        </div>
      </header>

      {/* Customers and guests don't see reservations as their own count: a held spot is simply taken. */}
      {showOverview && <SummaryCards level={raw.level} levelName={raw.floors.find((f) => f.code === raw.level)?.name} counts={raw.counts} rate={raw.hourlyRate} showReserved={isStaff(user)} floors={raw.floors} onLevelChange={raw.setLevel} />}

      {showSpots ? (
        <div className="split">
          <SpotGrid
            levels={raw.floors}
            level={raw.level}
            onLevelChange={raw.setLevel}
            spots={raw.levelSpots}
            selected={raw.selected}
            onSelect={raw.select}
          />
          <aside className="side">
            <SpotDetail key={raw.selected} id={raw.selected} spot={raw.selectedSpot} onReserve={openReserve} onRelease={release} />
            {showOverview && <MapCard />}
          </aside>
        </div>
      ) : (
        <MapCard />
      )}

      {/* Recent activity is for signed-in users only. */}
      {user && showOverview && <ActivityLog entries={raw.log} />}

      {showSpots && (
        <ReserveDialog
          open={Boolean(reserving && user)}
          spotCode={reserving}
          cars={raw.myVehicles}
          rate={raw.hourlyRate}
          rules={raw.rules}
          onClose={() => setReserving(null)}
          onReserve={(details) => raw.reserve(reserving, details)}
          onAddCar={addCar}
        />
      )}
    </>
  );
}

/**
 * ServerBanner component.
 * Displays an error banner when the API or database server is unreachable, with a retry button.
 * The banner automatically retries every 15 seconds.
 * 
 * @returns JSX.Element | null - The rendered banner or null if no error.
 */
function ServerBanner() {
  // Get the error and refresh function from the parking store.
  const { error, refresh } = useParkingStore();
  // Check if there is an error; if not, return null.
  if (!error) return null;
  // Otherwise, render the error banner with the error message and a retry button.
  return (
    <div className="server-banner" role="alert">
      <span>{error}</span>
      <button type="button" className="btn-inline" onClick={refresh}>
        Try again
      </button>
    </div>
  );
}
