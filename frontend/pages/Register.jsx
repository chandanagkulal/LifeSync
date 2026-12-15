
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import lifeSyncLogo from '../assets/logo_lifesync.png'
import { Eye, EyeOff } from 'lucide-react'

function Register() {
  const { register } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError('Please fill in all fields.')
      return
    }

    if (formData.name.trim().length < 2) {
      setError('Name must contain at least 2 characters.')
      return
    }

    if (formData.password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      setLoading(true)
      await register(
        formData.name.trim(),
        formData.email.trim().toLowerCase(),
        formData.password
      )

      setSuccess('Account created. Check your inbox and verify your email before logging in.')

      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
      })
    } catch (error) {
      setError(
        error.message ||
        'Unable to connect to the server. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="register-page">

      <style>{`
        * {
          box-sizing: border-box;
        }

        .register-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          background: radial-gradient(circle at 15% 10%, #fff3e8 0, transparent 34%),
            radial-gradient(circle at 90% 90%, #f7e8df 0, transparent 30%), #fcf9f5;
          font-family: 'Manrope', sans-serif;
        }

        .register-card {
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

        .register-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 30px 72px rgba(70, 45, 30, 0.17),
            0 8px 22px color-mix(in srgb, var(--ls-accent) 13%, transparent);
          border-color: var(--ls-accent);
        }

        .register-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
        }

        .register-logo {
          width: 96px;
          max-width: 100%;
          height: auto;
          display: block;
          border-radius: 11px;
          object-fit: contain;
        }

        .register-heading {
          margin-bottom: 18px;
        }

        .register-heading h1 {
          margin: 0;
          color: #302923;
          font-size: 24px;
          font-weight: 800;
        }

        .register-form {
          display: flex;
          flex-direction: column;
          gap: 13px;
        }

        .register-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .register-field label {
          color: #403831;
          font-size: 13px;
          font-weight: 700;
        }

        .register-field input {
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

        .register-field input::placeholder {
          color: #aaa198;
        }

        .register-field input:focus {
          border-color: var(--ls-accent);
          box-shadow: 0 0 0 3px rgba(159, 64, 45, 0.09);
        }

        .password-wrapper {
          position: relative;
        }

        .password-wrapper input {
          padding-right: 52px;
        }

        .password-toggle {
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

        .password-toggle:hover { background: var(--ls-accent-soft); }
        .password-toggle:focus-visible { outline: 2px solid var(--ls-accent); outline-offset: 1px; }

        .register-button {
          width: 100%;
          margin-top: 5px;
          padding: 14px;
          border: none;
          border-radius: 9px;
          background: var(--ls-accent);
          color: #ffffff;
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s;
        }

        .register-button:hover {
          background: var(--ls-accent-hover);
        }

        .register-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .register-message {
          padding: 12px;
          border-radius: 8px;
          font-size: 12px;
          line-height: 1.6;
        }

        .error-message {
          background: #fff0ed;
          color: #b42318;
        }

        .success-message {
          background: #edf8ef;
          color: #237a3b;
        }

        .register-message a {
          color: inherit;
          font-weight: 800;
        }

        .register-footer {
          margin-top: 18px;
          color: #827a72;
          text-align: center;
          font-size: 13px;
        }

        .register-footer a {
          color: var(--ls-accent);
          font-weight: 800;
          text-decoration: none;
        }

        .register-footer a:hover {
          text-decoration: underline;
        }

        .register-terms {
          margin: 16px 0 0;
          color: #aaa198;
          text-align: center;
          font-size: 11px;
        }

        @media (max-width: 500px) {
          .register-card {
            max-width: 380px;
            padding: 24px 22px;
          }

          .register-heading h1 {
            font-size: 23px;
          }
        }
      `}</style>

      <div className="register-card">

        {/* Brand */}
        <div className="register-brand">
          <img
            className="register-logo"
            src={lifeSyncLogo}
            alt="LifeSync"
          />
        </div>

        {/* Heading */}
        <div className="register-heading">
        <center><h1>Create your account</h1></center>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="register-form">

          <div className="register-field">
            <label htmlFor="name">Full Name</label>

            <input
              id="name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              minLength={2}
              maxLength={50}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="password">Password</label>

            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
                minLength={8}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="register-field">
            <label htmlFor="confirmPassword">
              Confirm Password
            </label>

            <div className="password-wrapper">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirmPassword}
                title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="register-message error-message">
              {error}
            </div>
          )}

          {success && (
            <div className="register-message success-message">
              {success}
              <Link to="/login"> Go to Login</Link>
            </div>
          )}

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

        </form>

        {/* Login Link */}
        <div className="register-footer">
          Already have an account?
          <Link to="/login"> Sign in</Link>
        </div>

        <p className="register-terms">
          Your personal life, organized in one place.
        </p>

      </div>
    </div>
  )
}

export default Register
