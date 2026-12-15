import { useEffect, useState } from 'react'
import { Megaphone, Pencil, Plus, Trash2, X } from 'lucide-react'
import { apiRequest } from '../services/api'

const emptyForm = { title: '', message: '', startsAt: '', endsAt: '', isPublished: true }
const toInputDate = (value) => value ? new Date(value).toISOString().slice(0, 16) : ''

function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAnnouncements = async () => {
    setLoading(true)
    try {
      const data = await apiRequest('/api/admin/announcements')
      setAnnouncements(data.announcements || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAnnouncements() }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId('')
  }

  const editAnnouncement = (announcement) => {
    setEditingId(announcement._id)
    setForm({
      title: announcement.title,
      message: announcement.message,
      startsAt: toInputDate(announcement.startsAt),
      endsAt: toInputDate(announcement.endsAt),
      isPublished: announcement.isPublished,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      ...form,
      startsAt: form.startsAt || new Date().toISOString(),
      endsAt: form.endsAt || null,
    }
    try {
      const data = await apiRequest(editingId ? `/api/admin/announcements/${editingId}` : '/api/admin/announcements', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })
      setSuccess(data.message)
      resetForm()
      await loadAnnouncements()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteAnnouncement = async (announcement) => {
    if (!window.confirm(`Delete “${announcement.title}”? This cannot be undone.`)) return
    setError('')
    try {
      const data = await apiRequest(`/api/admin/announcements/${announcement._id}`, { method: 'DELETE' })
      setSuccess(data.message)
      await loadAnnouncements()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-header"><div><span className="admin-eyebrow">PLATFORM MESSAGES</span><h1>Announcements</h1><p>Publish updates that appear to signed-in LifeSync users.</p></div></header>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {success && <div className="admin-success" role="status">{success}</div>}
      <div className="admin-announcement-layout">
        <section className="admin-section-card admin-announcement-form-card">
          <div className="admin-section-heading"><div><h2>{editingId ? 'Edit announcement' : 'Create announcement'}</h2><p>Users see published announcements during their active date range.</p></div>{editingId ? <button className="admin-icon-button" type="button" onClick={resetForm} aria-label="Cancel editing"><X size={17} /></button> : <Megaphone size={20} />}</div>
          <form className="admin-form" onSubmit={submit}>
            <label>Title<input value={form.title} minLength={3} maxLength={120} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
            <label>Message<textarea value={form.message} minLength={3} maxLength={1200} rows={5} onChange={(event) => setForm({ ...form, message: event.target.value })} required /></label>
            <div className="admin-form-grid"><label>Starts at<input type="datetime-local" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></label><label>Ends at (optional)<input type="datetime-local" value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /></label></div>
            <label className="admin-checkbox"><input type="checkbox" checked={form.isPublished} onChange={(event) => setForm({ ...form, isPublished: event.target.checked })} />Published</label>
            <div className="admin-form-actions"><button className="admin-primary-link" type="submit" disabled={saving}><Plus size={16} />{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create announcement'}</button>{editingId && <button type="button" className="admin-secondary-button" onClick={resetForm}>Cancel</button>}</div>
          </form>
        </section>
        <section className="admin-section-card">
          <div className="admin-section-heading"><div><h2>All announcements</h2><p>{announcements.length} total</p></div></div>
          {loading ? <div className="admin-empty">Loading announcements…</div> : announcements.length === 0 ? <div className="admin-empty">No announcements yet. Create one to share an update.</div> : (
            <div className="admin-announcement-list">
              {announcements.map((item) => (
                <article className="admin-announcement-item" key={item._id}>
                  <div className="admin-announcement-item-heading"><div><h3>{item.title}</h3><span className={`admin-status ${item.isPublished ? 'active' : 'inactive'}`}>{item.isPublished ? 'Published' : 'Draft'}</span></div><div className="admin-row-actions"><button type="button" onClick={() => editAnnouncement(item)} aria-label={`Edit ${item.title}`}><Pencil size={15} /></button><button type="button" className="danger" onClick={() => deleteAnnouncement(item)} aria-label={`Delete ${item.title}`}><Trash2 size={15} /></button></div></div>
                  <p>{item.message}</p><small>Starts {new Date(item.startsAt).toLocaleString()}{item.endsAt ? ` · Ends ${new Date(item.endsAt).toLocaleString()}` : ''}</small>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default AdminAnnouncements
