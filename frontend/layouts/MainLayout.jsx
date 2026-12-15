
import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import MainTopBar from '../components/MainTopBar'
import AnnouncementsBanner from '../components/AnnouncementsBanner'

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <div className="main-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="main-content">
        <MainTopBar onMenuToggle={() => setSidebarOpen((open) => !open)} menuOpen={sidebarOpen} />
        <AnnouncementsBanner />
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout
