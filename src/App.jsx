import { useState } from 'react'
import { ShiftProvider } from './context/ShiftContext'
import Sidebar from './components/Sidebar'
import { ToastProvider } from './components/Toast'
import Dashboard from './pages/Dashboard'
import DataEntry from './pages/DataEntry'
import History from './pages/History'
import MasterManagement from './pages/MasterManagement'
import BackupRestore from './pages/BackupRestore'

const PAGES = {
  dashboard: Dashboard,
  entry:     DataEntry,
  history:   History,
  master:    MasterManagement,
  backup:    BackupRestore,
}

export default function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const PageComponent = PAGES[activePage] || Dashboard

  return (
    <ShiftProvider>
      <div className="app-shell">
        <Sidebar activePage={activePage} onNavigate={setActivePage} />
        <div className="main-area">
          <PageComponent />
        </div>
      </div>
      <ToastProvider />
    </ShiftProvider>
  )
}
