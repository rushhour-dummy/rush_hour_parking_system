// Profile | Settings switch at the top of both account pages, so people can move
// between them without opening the profile menu.
const TABS = [
  { view: 'profile', label: 'Profile', href: '#profile' },
  { view: 'settings', label: 'Settings', href: '#settings' },
];

export default function AccountTabs({ current, onOpenView }) {
  return (
    <nav className="account-tabs" aria-label="Account pages">
      {TABS.map((t) => (
        <a
          key={t.view}
          href={t.href}
          className={`account-tab${current === t.view ? ' is-active' : ''}`}
          aria-current={current === t.view ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault(); // stay put; the app scrolls to the top itself
            if (current !== t.view) onOpenView?.(t.view);
          }}
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}
