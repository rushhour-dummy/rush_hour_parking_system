import AccountCard from '../components/AccountCard.jsx'; // Import the AccountCard component
import { useSettings } from '../settings.jsx'; // Import the useSettings hook

// Customers: balance owed and every payment transaction on their account.
/**
 * @description Renders the payments page.
 * @returns {JSX.Element} The payments page.
 */
export default function PaymentsPage() {
  const { settings } = useSettings();
  return ( // Render the payments page
    <div className="page-stack">
      <header>
        <div className="muted small">Account</div>
        <h1>Payments</h1>
      </header>
      <AccountCard timeFormat={settings.timeFormat} />
    </div>
  );
}
