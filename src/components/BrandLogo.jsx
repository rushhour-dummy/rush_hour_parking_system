import logo from '../assets/rushhour-logo.jpg';

// The app logo (from Assets/RushHour_Logo.png, cropped square and shrunk).
// Decorative: the app name always sits next to it or in the button's label.
export default function BrandLogo({ className = '' }) {
  return <img src={logo} alt="" aria-hidden="true" className={`brand-mark brand-logo ${className}`.trim()} />;
}
