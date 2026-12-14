
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import MainTopBar from '../components/MainTopBar'

function MainLayout() {
  return (
    <div className="main-layout">
      <Sidebar />

      <main className="main-content">
        <MainTopBar />
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout
