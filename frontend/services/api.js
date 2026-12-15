export const API_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

export const NOTIFICATIONS_UPDATED_EVENT = 'lifesync:notifications-updated'
export const FINANCE_UPDATED_EVENT = 'lifesync:finance-updated'

export function getAuthToken() {
  return localStorage.getItem('lifesyncToken')
}

export function clearAuthSession() {
  localStorage.removeItem('lifesyncToken')
  localStorage.removeItem('lifesyncUser')
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken()
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (response.status === 401) {
    clearAuthSession()
  }

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }

  return data
}
