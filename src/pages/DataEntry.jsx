import { useState, useEffect } from 'react'
import Header from '../components/Header'
import {
  getInitialMaster, saveMaster, getHistory, saveHistory,
  calcTonnage, getWeightPerShot, LADLE_TYPES, getLadleType, getMaxThreshold
} from '../utils/ladleLogic'
import { useShift } from '../context/ShiftContext'
import { toast } from '../components/Toast'
import { Save, Calculator, RefreshCw } from 'lucide-react'

export default function DataEntry() {
  const { date, setDate, shift, setShift, time, setTime } = useShift()
  const [master, setMaster] = useState([])
  const [history, setHistory] = useState([])
  const [showInitialSetup, setShowInitialSetup] = useState(false)

  // --- Initial Tonnage form ---
  const [initTonnageMap, setInitTonnageMap] = useState({})

  // --- Daily Shot form ---
  const [shotType, setShotType]     = useState('FC')
  const [shotLadleId, setShotLadleId] = useState('')
  const [shots, setShots]           = useState('')
  const [preview, setPreview]       = useState(null)

  useEffect(() => {
    const m = getInitialMaster()
    setMaster(m)
    setHistory(getHistory())
    const map = {}
    m.forEach(l => { map[l.id] = l.initialTonnage ?? 0 })
    setInitTonnageMap(map)
  }, [])

  useEffect(() => {
    if (shotLadleId && shots !== '') {
      const s = parseFloat(shots)
      if (!isNaN(s) && s >= 0) {
        const tonPerShot = getWeightPerShot(Number(shotLadleId))
        const ladle = master.find(l => l.id === Number(shotLadleId))
        const prev = ladle ? ladle.cumulativeTonnage : 0
        const added = s * tonPerShot
        const newCum = prev + added
        setPreview({ added: added.toFixed(3), newCum: newCum.toFixed(3), max: getMaxThreshold(Number(shotLadleId)) })
      } else { setPreview(null) }
    } else { setPreview(null) }
  }, [shotLadleId, shots, master])

  const activeLadles = master.filter(l => l.active && l.type === shotType)

  // Save initial tonnage for all ladles
  const handleSaveInitTonnage = () => {
    const updated = master.map(l => ({
      ...l,
      initialTonnage: parseFloat(initTonnageMap[l.id]) || 0,
      cumulativeTonnage: parseFloat(initTonnageMap[l.id]) || 0,
    }))
    saveMaster(updated)
    setMaster(updated)
    window.dispatchEvent(new Event('ladle-updated'))
    toast('Initial tonnage saved successfully!', 'success')
  }

  // Log a shot entry
  const handleSaveShot = () => {
    if (!shotLadleId) { toast('Please select a ladle.', 'error'); return }
    const s = parseInt(shots, 10)
    if (isNaN(s) || s <= 0) { toast('Enter a valid number of shots.', 'error'); return }

    const ladleId = Number(shotLadleId)
    const ladle = master.find(l => l.id === ladleId)
    if (!ladle) { toast('Ladle not found.', 'error'); return }
    if (!ladle.active) { toast('This ladle is inactive.', 'error'); return }

    const addedTon = calcTonnage(s, ladleId)
    const newCum   = ladle.cumulativeTonnage + addedTon

    const entry = {
      id: Date.now(),
      date, shift, time,
      ladleId,
      shots: s,
      addedTonnage: addedTon,
      cumulativeAfter: newCum,
      timestamp: new Date().toISOString(),
    }

    const updatedHistory = [entry, ...history]
    const updatedMaster  = master.map(l =>
      l.id === ladleId ? { ...l, cumulativeTonnage: newCum } : l
    )

    saveHistory(updatedHistory)
    saveMaster(updatedMaster)
    setHistory(updatedHistory)
    setMaster(updatedMaster)
    window.dispatchEvent(new Event('ladle-updated'))

    toast(`Ladle #${ladleId}: +${addedTon.toFixed(3)}T → ${newCum.toFixed(3)}T total`, 'success')
    setShots('')
    setShotLadleId('')
    setPreview(null)
  }

  return (
    <>
      <Header title="Data Entry" />
      <main className="page">
        <div className="page-header fade-up">
          <h1>Data Entry</h1>
          <p>Log daily shots per ladle or set initial tonnage.</p>
        </div>

        {/* ── Daily Shot Entry ── */}
        <div className="card fade-up">
          <div className="card-title"><span className="dot" />Daily Shot Entry</div>

          <div className="form-grid" style={{ maxWidth: 600, marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="entry-date">Date</label>
              <input type="date" id="entry-date" className="form-input" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Shift</label>
              <div className="toggle-group" style={{ width: '100%', height: 38 }}>
                {['Red', 'White'].map(s => (
                  <button key={s} className={`toggle-btn${shift === s ? ' active' : ''}`} onClick={() => setShift(s)} style={{ flex: 1 }}>{s}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <div className="toggle-group" style={{ width: '100%', height: 38 }}>
                {['Day', 'Night'].map(t => (
                  <button key={t} className={`toggle-btn${time === t ? ' active' : ''}`} onClick={() => setTime(t)} style={{ flex: 1 }}>{t}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-group" style={{ maxWidth: 600, marginBottom: 18 }}>
            <label className="form-label">Type</label>
            <div className="tabs" style={{ marginBottom: 0 }}>
              {['FC', 'FCD'].map(t => (
                <button
                  key={t}
                  id={`entry-tab-${t}`}
                  className={`tab-btn${shotType === t ? ' active' : ''}`}
                  onClick={() => { setShotType(t); setShotLadleId(''); setShots(''); }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid" style={{ maxWidth: 600 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="shot-ladle-select">Ladle ID</label>
              <select
                id="shot-ladle-select"
                className="form-select"
                value={shotLadleId}
                onChange={e => setShotLadleId(e.target.value)}
              >
                <option value="">-- Select Ladle --</option>
                {activeLadles.map(l => (
                  <option key={l.id} value={l.id}>
                    Ladle #{l.id} — {l.cumulativeTonnage.toFixed(2)}T / {LADLE_TYPES[l.type].maxThreshold}T
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="shot-count">Total Shots</label>
              <input
                id="shot-count"
                type="number" min="1" step="1"
                className="form-input"
                value={shots}
                onChange={e => setShots(e.target.value)}
                placeholder="e.g. 12"
              />
              {shotLadleId && (
                <div className="form-hint">
                  Weight per shot: {LADLE_TYPES[shotType]?.weightPerShot}T ({shotType === 'FC' ? '1270' : '800'} kg)
                </div>
              )}
            </div>
          </div>

          {/* Preview calculation */}
          {preview && (
            <div style={{
              margin: '16px 0', padding: '14px 18px',
              background: 'var(--surface2)', borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              display: 'flex', gap: 24, flexWrap: 'wrap', fontSize: 13
            }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Added:</span> <strong>+{preview.added}T</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>New Total:</span> <strong style={{ color: preview.newCum >= preview.max ? 'var(--red)' : 'var(--green)' }}>{preview.newCum}T</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Max:</span> <strong>{preview.max}T</strong></div>
              {parseFloat(preview.newCum) >= preview.max && (
                <div style={{ color: 'var(--red)', fontWeight: 700 }}>⚠ Will exceed threshold!</div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button
              id="save-shot-btn"
              className="btn btn-primary"
              onClick={handleSaveShot}
              disabled={!shotLadleId || !shots}
            >
              <Calculator size={15} /> Log Shot
            </button>
            <button
              id="clear-shot-btn"
              className="btn btn-secondary"
              onClick={() => { setShotLadleId(''); setShots(''); setPreview(null) }}
            >
              <RefreshCw size={14} /> Clear
            </button>
          </div>
        </div>

        <div className="divider" style={{ margin: '32px 0' }} />

        {/* ── Initial Tonnage Section ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, margin: 0 }}>Initial Setup (One Time)</h2>
          <button className="btn btn-secondary" onClick={() => setShowInitialSetup(!showInitialSetup)}>
            {showInitialSetup ? 'Hide Setup' : 'Show Setup'}
          </button>
        </div>

        {showInitialSetup && (
          <div className="card fade-up">
          <div className="card-title"><span className="dot" />Initial Tonnage Setup</div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            Set the starting cumulative tonnage for each ladle. Update anytime to correct errors.
          </p>

          {/* FC Group */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--red)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
              FC Ladles (10–18) — 1.27T/shot, max 600T
            </div>
            <div className="form-grid">
              {master.filter(l => l.type === 'FC').map(l => (
                <div className="form-group" key={l.id}>
                  <label className="form-label" htmlFor={`init-${l.id}`}>Ladle #{l.id}</label>
                  <input
                    id={`init-${l.id}`}
                    type="number" min="0" step="0.01"
                    className="form-input"
                    value={initTonnageMap[l.id] ?? ''}
                    onChange={e => setInitTonnageMap(prev => ({ ...prev, [l.id]: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* FCD Group */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--orange)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
              FCD Ladles (19–21) — 0.80T/shot, max 500T
            </div>
            <div className="form-grid">
              {master.filter(l => l.type === 'FCD').map(l => (
                <div className="form-group" key={l.id}>
                  <label className="form-label" htmlFor={`init-${l.id}`}>Ladle #{l.id}</label>
                  <input
                    id={`init-${l.id}`}
                    type="number" min="0" step="0.01"
                    className="form-input"
                    value={initTonnageMap[l.id] ?? ''}
                    onChange={e => setInitTonnageMap(prev => ({ ...prev, [l.id]: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          <button id="save-init-tonnage" className="btn btn-primary" onClick={handleSaveInitTonnage}>
            <Save size={15} /> Save Initial Tonnage
          </button>
        </div>
        )}
      </main>
    </>
  )
}
