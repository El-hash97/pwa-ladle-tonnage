import { useRef } from 'react'
import Header from '../components/Header'
import { exportData, importData } from '../utils/ladleLogic'
import { toast } from '../components/Toast'
import { Download, Upload, ShieldCheck, AlertTriangle } from 'lucide-react'

export default function BackupRestore() {
  const fileRef = useRef(null)

  const handleExport = () => {
    try {
      exportData()
      toast('Backup downloaded successfully!', 'success')
    } catch {
      toast('Export failed. Please try again.', 'error')
    }
  }

  const handleImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const ok = importData(ev.target.result)
      if (ok) {
        window.dispatchEvent(new Event('ladle-updated'))
        toast('Data restored successfully! Pages will reflect the new data.', 'success')
      } else {
        toast('Import failed. Invalid file format.', 'error')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <>
      <Header title="Backup & Restore" />
      <main className="page">
        <div className="page-header fade-up">
          <h1>Backup & Restore</h1>
          <p>Protect your data against browser cache clears by exporting and importing JSON backups.</p>
        </div>

        <div className="backup-grid fade-up">
          {/* Export */}
          <div className="backup-card">
            <Download size={36} className="backup-icon" />
            <div className="backup-title">Export Data</div>
            <div className="backup-desc">
              Download a complete JSON backup of all ladle master data and shot history from this browser.
              Store it safely on your PC or shared drive.
            </div>
            <button id="export-btn" className="btn btn-primary" onClick={handleExport}>
              <Download size={15} /> Export to JSON
            </button>
          </div>

          {/* Import */}
          <div className="backup-card">
            <Upload size={36} className="backup-icon" />
            <div className="backup-title">Import / Restore</div>
            <div className="backup-desc">
              Restore data from a previously exported JSON backup. This will overwrite all current data.
              Use after browser cache is cleared or on a new device.
            </div>
            <input
              id="import-file-input"
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImport}
            />
            <button id="import-btn" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Import from JSON
            </button>
          </div>
        </div>

        {/* Info cards */}
        <div style={{ marginTop: 28, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          <div className="card fade-up">
            <div className="card-title"><ShieldCheck size={15} style={{ color: 'var(--green)' }} /> Best Practices</div>
            <ul style={{ fontSize: 13, color: 'var(--text-muted)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li>Export at the end of every shift as a routine backup.</li>
              <li>Store backups in a shared network folder accessible to all operators.</li>
              <li>Label backup files with the date for easy reference (auto-named).</li>
              <li>Import the latest backup when accessing the app on a new browser/device.</li>
            </ul>
          </div>

          <div className="card fade-up">
            <div className="card-title"><AlertTriangle size={15} style={{ color: 'var(--yellow)' }} /> Caution</div>
            <ul style={{ fontSize: 13, color: 'var(--text-muted)', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <li>Importing data will <strong style={{ color: 'var(--text)' }}>overwrite</strong> all existing data in this browser.</li>
              <li>Browser cache clearing (<kbd>Ctrl+Shift+Del</kbd>) will erase local data — always keep a backup.</li>
              <li>PWA installs share the same localStorage as the browser.</li>
            </ul>
          </div>
        </div>
      </main>
    </>
  )
}
