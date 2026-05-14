import { useState, useEffect } from 'react'
import Header from '../components/Header'
import {
  getInitialMaster, saveMaster, getHistory, saveHistory,
  getMaxThreshold, getStatusColor, LADLE_TYPES
} from '../utils/ladleLogic'
import { toast } from '../components/Toast'
import { ToggleLeft, ToggleRight, RefreshCw, Save } from 'lucide-react'

export default function MasterManagement() {
  const [master, setMaster] = useState([])
  const [remarks, setRemarks] = useState({})
  const [confirmReset, setConfirmReset] = useState(null)

  useEffect(() => {
    const m = getInitialMaster()
    setMaster(m)
    const r = {}
    m.forEach(l => { r[l.id] = l.remark || '' })
    setRemarks(r)
  }, [])

  const toggleActive = (ladleId) => {
    const ladle = master.find(l => l.id === ladleId)
    if (!ladle) return

    // If deactivating and no remark, warn
    if (ladle.active && !remarks[ladleId]?.trim()) {
      toast('Please enter a remark before deactivating this ladle.', 'error')
      return
    }

    const updated = master.map(l =>
      l.id === ladleId
        ? { ...l, active: !l.active, remark: remarks[ladleId] || l.remark }
        : l
    )
    saveMaster(updated)
    setMaster(updated)
    window.dispatchEvent(new Event('ladle-updated'))
    toast(`Ladle #${ladleId} ${ladle.active ? 'deactivated' : 'activated'}.`, ladle.active ? 'info' : 'success')
  }

  const saveRemark = (ladleId) => {
    const updated = master.map(l =>
      l.id === ladleId ? { ...l, remark: remarks[ladleId] || '' } : l
    )
    saveMaster(updated)
    setMaster(updated)
    toast(`Remark saved for Ladle #${ladleId}.`, 'success')
  }

  const resetLadle = (ladleId) => {
    if (confirmReset !== ladleId) {
      setConfirmReset(ladleId)
      setTimeout(() => setConfirmReset(null), 4000)
      return
    }

    // Preserve history, reset cumulative
    const updated = master.map(l =>
      l.id === ladleId ? { ...l, cumulativeTonnage: 0, initialTonnage: 0 } : l
    )
    saveMaster(updated)
    setMaster(updated)
    setConfirmReset(null)
    window.dispatchEvent(new Event('ladle-updated'))
    toast(`Ladle #${ladleId} tonnage reset to 0T. History preserved.`, 'success')
  }

  const renderGroup = (type) => {
    const ladles = master.filter(l => l.type === type)
    const cfg = LADLE_TYPES[type]
    return (
      <div className="section-gap">
        <div style={{
          fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.5px', color: type === 'FC' ? 'var(--red)' : 'var(--orange)',
          marginBottom: 14
        }}>
          {type} Ladles — {cfg.weightPerShot}T/shot, max {cfg.maxThreshold}T
        </div>
        <div className="master-grid">
          {ladles.map(ladle => {
            const max   = getMaxThreshold(ladle.id)
            const pct   = Math.min((ladle.cumulativeTonnage / max) * 100, 100)
            const color = getStatusColor(ladle.cumulativeTonnage, ladle.id)
            const isReset = confirmReset === ladle.id
            return (
              <div key={ladle.id} className={`master-card${ladle.active ? '' : ' inactive'}`}>
                <div className="master-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="master-ladle-id" style={{ color }}>#{ladle.id}</span>
                    <span className={`master-type-badge ${ladle.type}`}>{ladle.type}</span>
                  </div>
                  <span style={{
                    padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700,
                    background: ladle.active ? 'rgba(76,175,80,0.15)' : 'rgba(255,255,255,0.06)',
                    color: ladle.active ? 'var(--green)' : 'var(--text-dim)',
                  }}>
                    {ladle.active ? '● Active' : '○ Inactive'}
                  </span>
                </div>

                {/* Progress */}
                <div>
                  <div className="master-cumulative">
                    Cumulative: <span style={{ color }}>{ladle.cumulativeTonnage.toFixed(2)}T</span> / {max}T
                  </div>
                  <div className="progress-bar-wrap" style={{ marginTop: 6 }}>
                    <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>

                {/* Remark */}
                <div className="form-group">
                  <label className="form-label" htmlFor={`remark-${ladle.id}`}>
                    Remark {!ladle.active && <span style={{ color: 'var(--red)' }}>*</span>}
                  </label>
                  <textarea
                    id={`remark-${ladle.id}`}
                    className="remark-input"
                    rows={2}
                    placeholder={ladle.active ? 'e.g. Under inspection...' : 'Required — e.g. Relining, Cracked, Out of Service'}
                    value={remarks[ladle.id] || ''}
                    onChange={e => setRemarks(prev => ({ ...prev, [ladle.id]: e.target.value }))}
                  />
                </div>

                {/* Actions */}
                <div className="master-actions">
                  <button
                    id={`toggle-ladle-${ladle.id}`}
                    className={`btn btn-sm ${ladle.active ? 'btn-danger' : 'btn-success'}`}
                    onClick={() => toggleActive(ladle.id)}
                  >
                    {ladle.active ? <><ToggleRight size={13} /> Deactivate</> : <><ToggleLeft size={13} /> Activate</>}
                  </button>

                  <button
                    id={`save-remark-${ladle.id}`}
                    className="btn btn-secondary btn-sm"
                    onClick={() => saveRemark(ladle.id)}
                  >
                    <Save size={12} /> Save
                  </button>

                  <button
                    id={`reset-ladle-${ladle.id}`}
                    className={`btn btn-sm ${isReset ? 'btn-primary pulse' : 'btn-secondary'}`}
                    onClick={() => resetLadle(ladle.id)}
                  >
                    <RefreshCw size={12} />
                    {isReset ? 'Confirm Reset?' : 'Reset Cycle'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <>
      <Header title="Master Management" />
      <main className="page">
        <div className="page-header fade-up">
          <h1>Master Management</h1>
          <p>Activate/deactivate ladles, record maintenance remarks, and reset cycles after relining.</p>
        </div>

        <div className="fade-up">
          {renderGroup('FC')}
          <div className="divider" />
          {renderGroup('FCD')}
        </div>
      </main>
    </>
  )
}
