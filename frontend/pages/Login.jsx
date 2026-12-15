
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import lifeSyncLogo from '../assets/logo_lifesync.png'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.email.trim() || !formData.password) {
      setError('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)

      const user = await login(
        formData.email.trim().toLowerCase(),
        formData.password
      )

      navigate(user?.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    } catch (error) {
      setError(
        error.message || 'Unable to connect to the server.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <style>{`
        .login-page,
        .login-page * {
          box-sizing: border-box;
        }

        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          background: radial-gradient(circle at 15% 10%, #fff3e8 0, transparent 34%),
            radial-gradient(circle at 90% 90%, #f7e8df 0, transparent 30%), #fcf9f5;
          font-family: 'Manrope', sans-serif;
        }

        .login-card {
          width: 100%;
          max-width: 420px;
          padding: 30px 34px;
          background: #ffffff;
          border: 1px solid var(--ls-accent-border);
          border-radius: 20px;
          box-shadow: 0 24px 60px rgba(70, 45, 30, 0.14),
            0 6px 18px color-mix(in srgb, var(--ls-accent) 9%, transparent);
          transition: box-shadow .2s ease, transform .2s ease, border-color .2s ease;
        }

        .login-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 30px 72px rgba(70, 45, 30, 0.17),
            0 8px 22px color-mix(in srgb, var(--ls-accent) 13%, transparent);
          border-color: var(--ls-accent);
        }

        .login-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
        }

        .login-logo {
          width: 96px;
          max-width: 100%;
          height: auto;
          display: block;
          border-radius: 11px;
          object-fit: contain;
        }

        .login-heading {
          margin-bottom: 22px;
        }

        .login-heading h1 {
          margin: 0;
          color: #302923;
          font-size: 24px;
          font-weight: 800;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 15px;
        }

        .login-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .login-field label {
          color: #403831;
          font-size: 13px;
          font-weight: 700;
        }

        .login-field input {
          width: 100%;
          padding: 13px 14px;
          border: 1px solid #e8e0d8;
          border-radius: 9px;
          outline: none;
          background: #fffdfa;
          color: #302923;
          font-family: inherit;
          font-size: 13px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .login-field input::placeholder {
          color: #aaa198;
        }

        .login-field input:focus {
          border-color: var(--ls-accent);
          box-shadow: 0 0 0 3px rgba(159, 64, 45, 0.09);
        }

        .login-password-wrapper {
          position: relative;
        }

        .login-password-wrapper input {
          padding-right: 52px;
        }

        .login-password-toggle {
          position: absolute;
          top: 50%;
          right: 7px;
          width: 38px;
          height: 38px;
          transform: translateY(-50%);
          border: none;
          border-radius: 8px;
          background: transparent;
          color: var(--ls-accent);
          cursor: pointer;
        }

        .login-password-toggle:hover { background: var(--ls-accent-soft); }
        .login-password-toggle:focus-visible { outline: 2px solid var(--ls-accent); outline-offset: 1px; }

        .login-button {
          width: 100%;
          margin-top: 5px;
          padding: 14px;
          border: none;
          border-radius: 9px;
          background: var(--ls-accent);
          color: white;
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s;
        }

        .login-button:hover {
          background: var(--ls-accent-hover);
        }

        .login-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .login-error {
          padding: 12px;
          border-radius: 8px;
          background: #fff0ed;
          color: #b42318;
          font-size: 12px;
          line-height: 1.6;
        }

        .login-footer {
          margin-top: 20px;
          color: #827a72;
          text-align: center;
          font-size: 13px;
        }

        .login-footer a {
          color: var(--ls-accent);
          font-weight: 800;
          text-decoration: none;
        }

        .login-footer a:hover {
          text-decoration: underline;
        }

        .login-terms {
          margin: 18px 0 0;
          color: #aaa198;
          text-align: center;
          font-size: 11px;
        }

        @media (max-width: 500px) {
          .login-card {
            max-width: 380px;
            padding: 26px 22px;
          }

          .login-heading h1 {
            font-size: 23px;
          }
        }
      `}</style>

      <div className="login-card">
        <div className="login-brand">
          <img
            className="login-logo"
            src={lifeSyncLogo}
            alt="LifeSync"
          />
        </div>

        <div className="login-heading">
         <center><h1>Sign in to LifeSync</h1></center>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>

            <div className="login-password-wrapper">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="login-footer">
          Don't have an account? <Link to="/register">Create Account</Link>
        </div>

        <p className="login-terms">
          Your personal life, organized in one place.
        </p>
      </div>
    </div>
  )
}

export default Login
