import { useState } from 'react' // Import the useState hook from React for managing component state.
import './Login.css' // Import the CSS file for styling the login page.

/**
 * @description
 * Renders the Google icon for social login.
 * 
 * @returns {JSX.Element} - The rendered Google icon.
 */
function GoogleIcon() {
  // Render the Google icon SVG.
  return (
    <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  )
}

/**
 * @description
 * Renders the Apple icon for social login.
 * 
 * @returns {JSX.Element} - The rendered Apple icon.
 */
function AppleIcon() {
  // Render the Apple icon SVG.
  return (
    <svg width="14" height="14" viewBox="0 0 384 512" aria-hidden="true" fill="currentColor">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
    </svg>
  )
}

/**
 * @description
 * Renders the login page with email and password fields,
 * social login options,and a submit button.
 * 
 * @param {Object} props - The component props.
 * @param {Function} props.onLogin - Callback function to handle login.
 * @returns {JSX.Element} - The rendered login page.
 */
export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  /**
   * @description
   * Handles the login form submission,
   * triggering the onLogin callback with the email and a guest flag.
   * 
   * @param {Event} event - The form submission event.
   */
  function handleLogin(event) {
    event.preventDefault()
    // TODO: replace with real auth. For now any email gets you in.
    onLogin({ name: email, guest: false })
  }
  
  /**
   * @description
   * Handles social login attempts, currently showing a placeholder message.
   * 
   * @param {string} provider - The name of the social login provider.
   */
  function handleSocialLogin(provider) {
    // TODO: replace with real OAuth (Firebase / Supabase / etc.)
    setMessage(`Sign in with ${provider} is coming soon.`)
  }

  // Renders the main login page layout, including the header, form, and social login options.
  return (
    <main className="lg-page">
      <section className="lg-window">
        <div className="lg-body">
          <header className="lg-brand">
            <div className="lg-brand-icon">
              <img
                src="https://a.ltrbxd.com/resized/film-poster/5/0/5/1/7/50517-rush-hour-0-600-0-900-crop.jpg?v=43dae7f97d"
                alt="Rush Hour"
              />
            </div>
            <div>
              <h1>Rush Hour</h1>
              <p>Welcome to rush hour parking! We'll update this shortly. Wait with your car.</p>
            </div>
          </header>

          <form onSubmit={handleLogin}>
            <div className="lg-group">
              <label htmlFor="lg-email">Email:</label>
              <input
                id="lg-email"
                type="email"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="lg-group">
              <label htmlFor="lg-password">Password:</label>
              <div className="lg-password">
                <input
                  id="lg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button type="button" className="lg-show" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="lg-link-row">
              <button type="button" className="lg-link" onClick={() => setMessage('Password recovery is coming soon.')}>
                Forgot password?
              </button>
              <button type="button" className="lg-link" onClick={() => setMessage('Admin login is coming soon.')}>
                Are you an admin?
              </button>
            </div>

            <button type="submit" className="lg-primary">Sign In</button>
          </form>

          <div className="lg-divider"><span>or</span></div>

          <div className="lg-social">
            <button type="button" className="lg-btn" onClick={() => handleSocialLogin('Google')}>
              <GoogleIcon />
              <span>Google</span>
            </button>
            <button type="button" className="lg-btn" onClick={() => handleSocialLogin('Apple')}>
              <AppleIcon />
              <span>Apple</span>
            </button>
          </div>

          <button
            type="button"
            className="lg-btn lg-guest"
            onClick={() => onLogin({ name: 'Guest', guest: true })}
          >
            Continue as guest
          </button>

          {message && <p className="lg-message" role="status">{message}</p>}

          <div className="lg-register">
            No account?{' '}
            <button type="button" className="lg-link" onClick={() => setMessage('Account registration is coming soon.')}>
              Create one
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}