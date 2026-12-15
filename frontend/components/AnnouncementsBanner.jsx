import { useEffect, useState } from 'react'
import { Megaphone, X } from 'lucide-react'
import { apiRequest } from '../services/api'

function AnnouncementsBanner() {
  const [announcements, setAnnouncements] = useState([])
  const [dismissed, setDismissed] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('lifesyncDismissedAnnouncements') || '[]')
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    let active = true
    const loadAnnouncements = () => {
      apiRequest('/api/announcements')
        .then((data) => { if (active) setAnnouncements(data.announcements || []) })
        .catch(() => {})
    }

    loadAnnouncements()
    const intervalId = window.setInterval(loadAnnouncements, 30000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  const visible = announcements.filter((item) => !dismissed.includes(item._id))
  if (visible.length === 0) return null

  const dismissAnnouncement = (id) => {
    setDismissed((current) => {
      const next = current.includes(id) ? current : [...current, id]
      localStorage.setItem('lifesyncDismissedAnnouncements', JSON.stringify(next))
      return next
    })
  }

  return (
    <section className="announcements-banner" aria-label="LifeSync announcements">
      {visible.map((item) => (
        <article className="announcement-message" key={item._id}>
          <span className="announcement-mark"><Megaphone size={17} /></span>
          <div><strong>{item.title}</strong><p>{item.message}</p></div>
          <button type="button" onClick={() => dismissAnnouncement(item._id)} aria-label={`Dismiss ${item.title}`} title="Dismiss announcement"><X size={17} /></button>
        </article>
      ))}
    </section>
  )
}

export default AnnouncementsBanner
