import { LayoutDashboard, ClipboardList, History, Settings, Database, ChevronRight } from 'lucide-react'
import { useState, useRef } from 'react'

const NAV_ITEMS = [
  { id: 'dashboard',   label: 'Dashboard',        icon: LayoutDashboard },
  { id: 'entry',       label: 'Data Entry',        icon: ClipboardList },
  { id: 'history',     label: 'History',           icon: History },
  { id: 'master',      label: 'Master Management', icon: Settings },
  { id: 'backup',      label: 'Backup & Restore',  icon: Database },
]

export default function Sidebar({ activePage, onNavigate }) {
  const [logoUrl, setLogoUrl] = useState(localStorage.getItem('companyLogo') || '')
  const fileInputRef = useRef(null)

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setLogoUrl(reader.result)
        localStorage.setItem('companyLogo', reader.result)
      }
      reader.readAsDataURL(file)
    }
  }
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo" style={{ cursor: 'pointer' }} onClick={() => fileInputRef.current.click()} title="Click to upload logo (PNG/JPG)">
        {logoUrl ? (
          <img src={logoUrl} alt="Company Logo" style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 6, background: 'var(--surface2)', padding: 2 }} />
        ) : (
          <div className="logo-icon">ALT</div>
        )}
        <input type="file" accept="image/png, image/jpeg" style={{ display: 'none' }} ref={fileInputRef} onChange={handleLogoUpload} />
        <div>
          <div className="logo-text">All Ladle Tonnage</div>
          <div className="logo-sub">PT Toyota Mfg. Indonesia</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav" aria-label="Main navigation">
        <div className="nav-section-label">Menu</div>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <div
            key={id}
            id={`nav-${id}`}
            className={`nav-item${activePage === id ? ' active' : ''}`}
            onClick={() => onNavigate(id)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && onNavigate(id)}
          >
            <Icon size={17} />
            <span style={{ flex: 1 }}>{label}</span>
            {activePage === id && <ChevronRight size={14} />}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        v1.0.0 &nbsp;·&nbsp; 2026
      </div>
    </aside>
  )
}
