import { useEffect, useState } from 'react'
import { Search, ShieldCheck, UserRound, UserRoundX } from 'lucide-react'
import { apiRequest } from '../services/api'

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'Never'

function AdminUsers() {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [savingId, setSavingId] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    apiRequest(`/api/admin/users?q=${encodeURIComponent(query)}`)
      .then((data) => { if (active) setUsers(data.users || []) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [query])

  const viewUser = async (id) => {
    setError('')
    try {
      const data = await apiRequest(`/api/admin/users/${id}`)
      setSelectedUser(data.user)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const toggleStatus = async (user) => {
    const nextStatus = !user.isActive
    const action = nextStatus ? 'activate' : 'deactivate'
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}'s account?`)) return
    setSavingId(user._id)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/users/${user._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      })
      setUsers((current) => current.map((item) => item._id === user._id ? data.user : item))
      if (selectedUser?._id === user._id) setSelectedUser(data.user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingId('')
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-header"><div><span className="admin-eyebrow">ACCOUNT DIRECTORY</span><h1>User management</h1><p>Search accounts and manage access status.</p></div></header>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      <section className="admin-section-card">
        <label className="admin-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" /></label>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>User</th><th>Role</th><th>Registered</th><th>Last sign in</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="6" className="admin-table-empty">Loading users…</td></tr> : users.length === 0 ? <tr><td colSpan="6" className="admin-table-empty">No matching accounts.</td></tr> : users.map((user) => (
                <tr key={user._id}>
                  <td><strong>{user.name}</strong><small>{user.email}{!user.emailVerified && ' · unverified'}</small></td>
                  <td>{user.role === 'admin' ? <span className="admin-role"><ShieldCheck size={14} />Admin</span> : 'User'}</td>
                  <td>{formatDate(user.createdAt)}</td><td>{formatDate(user.lastLoginAt)}</td>
                  <td><span className={`admin-status ${user.isActive ? 'active' : 'inactive'}`}>{user.isActive ? 'Active' : 'Deactivated'}</span></td>
                  <td><div className="admin-row-actions"><button type="button" onClick={() => viewUser(user._id)}>Details</button><button type="button" className={user.isActive ? 'danger' : 'positive'} onClick={() => toggleStatus(user)} disabled={savingId === user._id}>{user.isActive ? <><UserRoundX size={14} />Deactivate</> : <><UserRound size={14} />Activate</>}</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selectedUser && (
        <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedUser(null) }}>
          <section className="admin-user-detail" role="dialog" aria-modal="true" aria-labelledby="admin-user-detail-title">
            <button className="admin-modal-close" type="button" onClick={() => setSelectedUser(null)} aria-label="Close details">×</button>
            <span className="admin-eyebrow">ACCOUNT DETAILS</span><h2 id="admin-user-detail-title">{selectedUser.name}</h2>
            <dl><dt>Email</dt><dd>{selectedUser.email}</dd><dt>Role</dt><dd>{selectedUser.role}</dd><dt>Account status</dt><dd>{selectedUser.isActive ? 'Active' : 'Deactivated'}</dd><dt>Email verified</dt><dd>{selectedUser.emailVerified ? 'Yes' : 'No'}</dd><dt>Registered</dt><dd>{formatDate(selectedUser.createdAt)}</dd><dt>Last login</dt><dd>{formatDate(selectedUser.lastLoginAt)}</dd></dl>
            <p className="admin-privacy-note">Personal tasks, financial records, and calendar data are not available in this panel.</p>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminUsers
