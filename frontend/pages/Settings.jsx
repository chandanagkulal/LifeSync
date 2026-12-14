
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { applyTheme, getSavedTheme } from '../utils/theme'
import {
  User,
  ShieldCheck,
  Bell,
  Palette,
  Save,
  LogOut,
  Lock,
  CheckCircle2,
  Settings as SettingsIcon,
} from 'lucide-react'
import { API_URL as SERVER_URL } from '../services/api'

const API_URL = `${SERVER_URL}/api/settings`

const defaultPreferences = {
  theme: 'Light',
  currency: 'INR',
  weekStartsOn: 'Monday',
  emailNotifications: true,
  reminders: true,
}

function Settings() {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const [profile, setProfile] = useState({
    name: '',
    email: '',
  })

  const [preferences, setPreferences] = useState(() => ({
    ...defaultPreferences,
    theme: getSavedTheme(),
  }))

  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [savingPreferences, setSavingPreferences] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Apply the selected theme immediately.
  useEffect(() => {
    if (preferences.theme !== 'System') return

    const mediaQuery = window.matchMedia(
      '(prefers-color-scheme: dark)'
    )

    const handleSystemThemeChange = () => {
      applyTheme('System')
    }

    mediaQuery.addEventListener('change', handleSystemThemeChange)

    return () => {
      mediaQuery.removeEventListener('change', handleSystemThemeChange)
    }
  }, [preferences.theme])

  useEffect(() => {
    return () => applyTheme(getSavedTheme())
  }, [])

  // Common authenticated API request.
  const request = useCallback(async (url, options = {}) => {
    const currentToken = localStorage.getItem('lifesyncToken')

    if (!currentToken) {
      throw new Error('Your session has expired. Please log in again.')
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${currentToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const data = await response.json().catch(() => ({}))

    if (response.status === 401) {
      logout()
      navigate('/login', { replace: true })
      throw new Error('Session expired. Please log in again.')
    }

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }, [logout, navigate])

  // Load profile and preferences from MongoDB.
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await request(API_URL)

        setProfile({
          name: data.profile?.name || '',
          email: data.profile?.email || '',
        })

        const savedPreferences = {
          ...defaultPreferences,
          ...(data.preferences || {}),
        }

        setPreferences(savedPreferences)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [request])

  const updatePreference = (field, value) => {
    setPreferences((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const handleThemeChange = (theme) => {
    updatePreference('theme', theme)
    applyTheme(theme)
  }

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  // Save profile.
  const handleProfileSave = async (e) => {
    e.preventDefault()
    clearMessages()

    try {
      setSavingProfile(true)

      const data = await request(`${API_URL}/profile`, {
        method: 'PUT',
        body: JSON.stringify({
          name: profile.name.trim(),
          email: profile.email.trim().toLowerCase(),
        }),
      })

      setProfile({
        name: data.profile.name,
        email: data.profile.email,
      })

      const storedUser = localStorage.getItem('lifesyncUser')

      if (storedUser) {
        try {
          const user = JSON.parse(storedUser)

          localStorage.setItem(
            'lifesyncUser',
            JSON.stringify({
              ...user,
              name: data.profile.name,
              email: data.profile.email,
            })
          )
        } catch {
          // The database profile has already been updated.
        }
      }

      setSuccess(data.message || 'Profile updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  // Change password.
  const handlePasswordSave = async (e) => {
    e.preventDefault()
    clearMessages()

    if (password.newPassword.length < 8) {
      setError('New password must contain at least 8 characters.')
      return
    }

    if (password.newPassword !== password.confirmPassword) {
      setError('New passwords do not match.')
      return
    }

    try {
      setSavingPassword(true)

      const data = await request(`${API_URL}/password`, {
        method: 'PUT',
        body: JSON.stringify(password),
      })

      setPassword({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })

      setSuccess(data.message || 'Password changed successfully.')
      logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingPassword(false)
    }
  }

  // Save preferences to MongoDB.
  const handlePreferencesSave = async () => {
    clearMessages()

    try {
      setSavingPreferences(true)

      const data = await request(`${API_URL}/preferences`, {
        method: 'PUT',
        body: JSON.stringify(preferences),
      })

      const savedPreferences = {
        ...defaultPreferences,
        ...(data.preferences || preferences),
      }

      setPreferences(savedPreferences)

      // Apply the saved theme immediately.
      applyTheme(savedPreferences.theme)
      localStorage.setItem('lifesyncTheme', savedPreferences.theme)

      // Make currency available to other pages.
      localStorage.setItem(
        'lifesyncCurrency',
        savedPreferences.currency
      )

      // Make the week-start preference available to Calendar.
      localStorage.setItem(
        'lifesyncWeekStartsOn',
        savedPreferences.weekStartsOn
      )

      setSuccess(data.message || 'Preferences saved successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingPreferences(false)
    }
  }

  // Logout.
  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to log out?'
    )

    if (!confirmed) return

    logout()
    navigate('/login', { replace: true })
  }

  if (loading) {
    return (
      <div className="settings-loading">
        Loading your settings...
      </div>
    )
  }

  const initial = profile.name
    ? profile.name.charAt(0).toUpperCase()
    : 'U'

  return (
    <div className="settings-page">
      <style>{`
        .settings-page {
          min-height: 100vh;
          padding: 30px;
          background: var(--ls-page);
          color: var(--ls-text);
          font-family: Manrope, sans-serif;
          transition: background .2s, color .2s;
        }

        .settings-page * {
          box-sizing: border-box;
        }

        .settings-header {
          margin-bottom: 25px;
        }

        .settings-header h1 {
          margin: 0 0 7px;
          font-size: 27px;
          font-weight: 800;
        }

        .settings-muted {
          color: var(--ls-muted);
          font-size: 12px;
        }

        .settings-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 270px;
          gap: 22px;
          align-items: start;
        }

        .settings-main {
          display: flex;
          flex-direction: column;
          gap: 19px;
          min-width: 0;
        }

        .settings-card,
        .settings-sidebar {
          background: var(--ls-card);
          color: var(--ls-text);
          border: 1px solid var(--ls-border);
          border-radius: 14px;
          padding: 22px;
          box-shadow: 0 3px 12px rgba(60,40,25,.025);
        }

        .settings-card-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 21px;
        }

        .settings-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          background: var(--ls-icon-bg);
          color: #9f402d;
        }

        .settings-card-heading h2 {
          margin: 0 0 4px;
          font-size: 15px;
          font-weight: 800;
        }

        .settings-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .settings-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .settings-field label {
          font-size: 12px;
          font-weight: 700;
          color: var(--ls-text);
        }

        .settings-field input,
        .settings-field select {
          width: 100%;
          padding: 11px 12px;
          border: 1px solid var(--ls-border);
          border-radius: 8px;
          background: var(--ls-input);
          color: var(--ls-text);
          font-size: 13px;
          font-family: inherit;
          outline: none;
        }

        .settings-field input:focus,
        .settings-field select:focus {
          border-color: #9f402d;
        }

        .settings-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 18px;
          padding: 11px 16px;
          border: 0;
          border-radius: 8px;
          background: #9f402d;
          color: white;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .settings-button:hover {
          background: #823322;
        }

        .settings-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .settings-toggle-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 15px 0;
          border-bottom: 1px solid var(--ls-border);
        }

        .settings-toggle-row:last-of-type {
          border-bottom: 0;
        }

        .settings-toggle-row strong {
          display: block;
          margin-bottom: 4px;
          font-size: 13px;
        }

        .settings-toggle {
          width: 42px;
          height: 23px;
          padding: 3px;
          border: 0;
          border-radius: 20px;
          flex-shrink: 0;
          cursor: pointer;
          transition: .2s;
        }

        .settings-toggle span {
          display: block;
          width: 17px;
          height: 17px;
          border-radius: 50%;
          background: white;
          transition: .2s;
        }

        .settings-toggle.active {
          background: #9f402d;
        }

        .settings-toggle.inactive {
          background: #a9a19b;
        }

        .settings-toggle.active span {
          margin-left: 19px;
        }

        .settings-toggle.inactive span {
          margin-left: 0;
        }

        .settings-sidebar {
          position: sticky;
          top: 20px;
        }

        .settings-avatar {
          display: grid;
          place-items: center;
          width: 65px;
          height: 65px;
          margin-bottom: 13px;
          border-radius: 50%;
          background: var(--ls-icon-bg);
          color: #9f402d;
          font-size: 23px;
          font-weight: 800;
        }

        .settings-sidebar h3 {
          margin: 0 0 5px;
          font-size: 15px;
          overflow-wrap: anywhere;
        }

        .settings-sidebar p {
          margin: 0;
          color: var(--ls-muted);
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .settings-sidebar-divider {
          margin: 20px 0;
          border: 0;
          border-top: 1px solid var(--ls-border);
        }

        .settings-logout {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          width: 100%;
          padding: 11px;
          border: 1px solid #efd7d1;
          border-radius: 8px;
          background: transparent;
          color: #c05b48;
          font-weight: 700;
          cursor: pointer;
        }

        .settings-logout:hover {
          background: var(--ls-icon-bg);
        }

        .settings-message {
          margin-bottom: 17px;
          padding: 12px 14px;
          border-radius: 8px;
          font-size: 12px;
        }

        .settings-error {
          background: #fff0ed;
          color: #a33c2b;
          border: 1px solid #f2d5ce;
        }

        .settings-success {
          background: #edf7ef;
          color: #347449;
          border: 1px solid #d5ead9;
        }

        .settings-loading {
          min-height: 100vh;
          padding: 40px;
          background: var(--ls-page);
          color: var(--ls-text);
        }

        @media(max-width: 850px) {
          .settings-layout {
            grid-template-columns: 1fr;
          }

          .settings-sidebar {
            position: static;
          }
        }

        @media(max-width: 550px) {
          .settings-page {
            padding: 17px;
          }

          .settings-form-grid {
            grid-template-columns: 1fr;
          }

          .settings-card,
          .settings-sidebar {
            padding: 17px;
          }
        }
      `}</style>

      <div className="settings-header">
        <h1>Settings</h1>
        <div className="settings-muted">
          Manage your account, security and preferences.
        </div>
      </div>

      {error && (
        <div className="settings-message settings-error">
          {error}
        </div>
      )}

      {success && (
        <div className="settings-message settings-success">
          <CheckCircle2
            size={15}
            style={{ verticalAlign: 'middle', marginRight: 7 }}
          />
          {success}
        </div>
      )}

      <div className="settings-layout">
        <div className="settings-main">

          {/* Profile */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">
                <User size={20} />
              </div>
              <div>
                <h2>Profile Information</h2>
                <div className="settings-muted">
                  Update your personal account information.
                </div>
              </div>
            </div>

            <form onSubmit={handleProfileSave}>
              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={profile.name}
                    minLength={2}
                    maxLength={50}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) =>
                      setProfile({ ...profile, email: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <button
                className="settings-button"
                type="submit"
                disabled={savingProfile}
              >
                <Save size={15} />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </section>

          {/* Password */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2>Security</h2>
                <div className="settings-muted">
                  Change your account password.
                </div>
              </div>
            </div>

            <form onSubmit={handlePasswordSave}>
              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>Current Password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password.currentPassword}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        currentPassword: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>New Password</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={password.newPassword}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        newPassword: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="settings-field">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={password.confirmPassword}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        confirmPassword: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <button
                className="settings-button"
                type="submit"
                disabled={savingPassword}
              >
                <Lock size={15} />
                {savingPassword ? 'Updating...' : 'Change Password'}
              </button>
            </form>
          </section>

          {/* Preferences */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">
                <Palette size={20} />
              </div>
              <div>
                <h2>Application Preferences</h2>
                <div className="settings-muted">
                  Configure the way LifeSync works.
                </div>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label>Appearance</label>
                <select
                  value={preferences.theme}
                  onChange={(e) =>
                    handleThemeChange(e.target.value)
                  }
                >
                  <option value="Light">Light</option>
                  <option value="Dark">Dark</option>
                  <option value="System">System Default</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Currency</label>
                <select
                  value={preferences.currency}
                  onChange={(e) =>
                    updatePreference('currency', e.target.value)
                  }
                >
                  <option value="INR">Indian Rupee (INR)</option>
                  <option value="USD">US Dollar (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="GBP">British Pound (GBP)</option>
                </select>
              </div>

              <div className="settings-field">
                <label>Week Starts On</label>
                <select
                  value={preferences.weekStartsOn}
                  onChange={(e) =>
                    updatePreference('weekStartsOn', e.target.value)
                  }
                >
                  <option value="Monday">Monday</option>
                  <option value="Sunday">Sunday</option>
                </select>
              </div>
            </div>

            <button
              className="settings-button"
              type="button"
              onClick={handlePreferencesSave}
              disabled={savingPreferences}
            >
              <Save size={15} />
              {savingPreferences ? 'Saving...' : 'Save Preferences'}
            </button>
          </section>

          {/* Notifications */}
          <section className="settings-card">
            <div className="settings-card-heading">
              <div className="settings-card-icon">
                <Bell size={20} />
              </div>
              <div>
                <h2>Notifications</h2>
                <div className="settings-muted">
                  Manage in-app reminders and email notifications.
                </div>
              </div>
            </div>

            <div className="settings-toggle-row">
              <div>
                <strong>Email Notifications</strong>
                <div className="settings-muted">
                  Your preference for email updates.
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.emailNotifications}
                aria-label="Email notifications"
                className={`settings-toggle ${
                  preferences.emailNotifications ? 'active' : 'inactive'
                }`}
                onClick={() =>
                  updatePreference(
                    'emailNotifications',
                    !preferences.emailNotifications
                  )
                }
              >
                <span />
              </button>
            </div>

            <div className="settings-toggle-row">
              <div>
                <strong>Reminders</strong>
                <div className="settings-muted">
                  Reminders for tasks, bills, subscriptions, and calendar events.
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.reminders}
                aria-label="Reminders"
                className={`settings-toggle ${
                  preferences.reminders ? 'active' : 'inactive'
                }`}
                onClick={() =>
                  updatePreference('reminders', !preferences.reminders)
                }
              >
                <span />
              </button>
            </div>

            <button
              className="settings-button"
              type="button"
              onClick={handlePreferencesSave}
              disabled={savingPreferences}
            >
              <Save size={15} />
              {savingPreferences
                ? 'Saving...'
                : 'Save Notification Settings'}
            </button>
          </section>
        </div>

        {/* Account summary */}
        <aside className="settings-sidebar">
          <div className="settings-avatar">{initial}</div>

          <h3>{profile.name}</h3>
          <p>{profile.email}</p>

          <hr className="settings-sidebar-divider" />

          <div className="settings-muted">
            <SettingsIcon
              size={14}
              style={{ verticalAlign: 'middle', marginRight: 6 }}
            />
            Account Information
          </div>

          <div style={{
            marginTop: 12,
            fontSize: 12,
            color: 'var(--ls-muted)',
            lineHeight: 1.8,
          }}>
            Your LifeSync profile and saved application preferences.
          </div>

          <hr className="settings-sidebar-divider" />

          <button
            className="settings-logout"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Log Out
          </button>
        </aside>
      </div>
    </div>
  )
}

export default Settings
