
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
          padding: 40px 20px;
          background: #fcf9f5;
          font-family: 'Manrope', sans-serif;
        }

        .login-card {
          width: 100%;
          max-width: 460px;
          padding: 42px;
          background: #ffffff;
          border: 1px solid #eee7df;
          border-radius: 18px;
          box-shadow: 0 12px 40px rgba(70, 45, 30, 0.06);
        }

        .login-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 38px;
        }

        .login-logo {
          width: 120px;
          max-width: 100%;
          height: auto;
          display: block;
          border-radius: 11px;
          object-fit: contain;
        }

        .login-heading {
          margin-bottom: 30px;
        }

        .login-eyebrow {
          margin-bottom: 9px;
          color: var(--ls-accent);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .login-heading h1 {
          margin: 0 0 9px;
          color: #302923;
          font-size: 27px;
          font-weight: 800;
        }

        .login-heading p:last-child {
          margin: 0;
          color: #827a72;
          font-size: 13px;
          line-height: 1.7;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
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
          padding-right: 65px;
        }

        .login-password-toggle {
          position: absolute;
          top: 50%;
          right: 13px;
          transform: translateY(-50%);
          border: none;
          background: transparent;
          color: var(--ls-accent);
          font-family: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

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
          margin-top: 28px;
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
          margin: 28px 0 0;
          color: #aaa198;
          text-align: center;
          font-size: 11px;
        }

        @media (max-width: 500px) {
          .login-card {
            padding: 28px 22px;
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
          <p className="login-eyebrow">WELCOME BACK</p>
          <h1>Sign in to LifeSync</h1>
          <p>
            Your personal life management platform is waiting for you.
          </p>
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
              >
                {showPassword ? 'Hide' : 'Show'}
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
