/**
 * @description
 * Formats a phone number as the user types.
 * 
 * @param {string} value - The raw phone number input.
 * @returns {string} The formatted phone number (e.g., 123-456-7890).
 * @example
 * formatPhone('5551234567') // '555-123-4567'
 */
export function formatPhone(value) {
  // Remove all non-digit characters and limit to 10 digits.
  const d = String(value ?? '').replace(/\D/g, '').slice(0, 10);
  // Check the length of the digits and format accordingly.
  // If the length is less than or equal to 3, return the digits as-is.
  if (d.length <= 3) return d;
  // If the length is less than or equal to 6, format as XXX-XXXX.
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  // Otherwise, format as XXX-XXX-XXXX.
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

/**
 * @description
 * Validates the phone number format.
 * The phone number is optional, but if provided, it must match the format XXX-XXX-XXXX.
 * Returns an empty string if the value is empty or if it matches the expected format.
 * 
 * @param {string} value - The phone number input.
 * @returns {string} An error message if the phone number is invalid, otherwise an empty string.
 */
export const phoneError = (value) =>
  value && !/^\d{3}-\d{3}-\d{4}$/.test(value) ? 'Enter the phone number as 123-456-7890.' : '';

/**
 * @description
 * A phone input component that formats the phone number as the user types.
 * This component ensures that the phone number is formatted as XXX-XXX-XXXX
 * while the user types.
 * 
 * @param {Object} props - The component props.
 * @param {string} props.value - The current phone number value.
 * @param {Function} props.onChange - The callback function to update the phone number value.
 * @param {Object} props.rest - Additional input props.
 * @returns {JSX.Element} The phone input component.
 */
export default function PhoneInput({ value, onChange, ...rest }) {
  // Format the phone number as the user types.
  return (
    <input
      type="tel"
      inputMode="numeric"
      placeholder="123-456-7890"
      maxLength={12}
      pattern="\d{3}-\d{3}-\d{4}"
      value={value}
      onChange={(e) => onChange(formatPhone(e.target.value))}
      {...rest}
    />
  );
}
