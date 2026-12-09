/**
 * @description
 * Sidebar component for the main navigation.
 * Renders a list of navigation items with an active state and optional counts.
 * Basically the left panel on desktop.
 * The logo and role badge live in the header above it.
 * 
 * @param {Object} props - The component props.
 * @param {Array} props.items - The list of navigation items.
 * @param {string} props.active - The label of the active navigation item.
 * @param {Function} props.onNavigate - The callback function for navigation.
 * @returns {JSX.Element} The rendered sidebar component.
 */
export default function Sidebar({ items, active, onNavigate }) {
  // Render the sidebar with the navigation items.
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="nav-list">
        {items.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className={`nav-link${active === item.label ? ' is-active' : ''}`}
            aria-current={active === item.label ? 'page' : undefined}
            onClick={() => onNavigate(item)}
          >
            {item.label}
            {item.count != null && <span className="nav-count">{item.count}</span>}
          </a>
        ))}
      </div>
    </nav>
  );
}
