import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, BarChart, Bar, Legend, Cell
} from 'recharts'
import Header from '../components/Header'
import {
  getInitialMaster, getHistory, LADLE_TYPES,
  getStatusColor, getMaxThreshold, getLadleType, formatDate
} from '../utils/ladleLogic'
import { useShift } from '../context/ShiftContext'
import { Activity, AlertTriangle, CheckCircle, Layers } from 'lucide-react'

function getStatusLabel(cumulative, ladleId, active) {
  if (!active) return 'Inactive'
  const max = getMaxThreshold(ladleId)
  const pct = cumulative / max
  if (pct >= 1)    return 'Over Limit'
  if (pct >= 0.85) return 'Critical'
  if (pct >= 0.7)  return 'Warning'
  return 'Safe'
}
function getStatusClass(label) {
  return { 'Over Limit': 'over', Critical: 'critical', Warning: 'warning', Safe: 'safe', Inactive: 'inactive' }[label] || 'safe'
}

function LadleCard({ ladle, history }) {
  const max = getMaxThreshold(ladle.id)
  const pct = Math.min((ladle.cumulativeTonnage / max) * 100, 100)
  const color = getStatusColor(ladle.cumulativeTonnage, ladle.id)
  const statusLabel = getStatusLabel(ladle.cumulativeTonnage, ladle.id, ladle.active)

  // Build chart data from history for this ladle
  const ladleHistory = history
    .filter(h => h.ladleId === ladle.id)
    .sort((a, b) => (a.timestamp || a.date).localeCompare(b.timestamp || b.date))
    .slice(-20) // last 20 shots
    .map((h, i) => ({ 
       dateLabel: `${formatDate(h.date)} ${h.time}`, 
       tonnage: h.cumulativeAfter || 0 
    }))

  // Ensure at least the current value shows
  if (ladleHistory.length === 0) {
    ladleHistory.push({ date: 'now', dateLabel: 'Current', tonnage: ladle.cumulativeTonnage })
  }

  return (
    <div className={`chart-card fade-up${ladle.cumulativeTonnage >= max ? ' over-limit' : ''}`}>
      <div className="chart-card-header">
        <div>
          <div className="chart-ladle-id">Ladle #{ladle.id}</div>
          <div className="chart-ladle-type">{ladle.type}</div>
        </div>
        <div className="tonnage-badge">
          <span className="tonnage-value" style={{ color }}>
            {ladle.cumulativeTonnage.toFixed(2)}T
          </span>
          <span className="tonnage-max">/ {max}T max</span>
        </div>
      </div>

      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span className={`status-badge ${getStatusClass(statusLabel)}`}>
          {statusLabel}
        </span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pct.toFixed(1)}% used</span>
      </div>

      {!ladle.active && ladle.remark && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: 8 }}>
          "{ladle.remark}"
        </div>
      )}

      <ResponsiveContainer width="100%" height={90}>
        <LineChart data={ladleHistory} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="dateLabel" tick={{ fontSize: 9 }} hide={ladleHistory.length <= 1} />
          <YAxis domain={[0, max + 20]} tick={{ fontSize: 9 }} />
          <Tooltip
            contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
            formatter={v => [`${v.toFixed(2)} T`, 'Tonnage']}
          />
          <ReferenceLine y={max} stroke="#ED1C24" strokeDasharray="4 2" strokeWidth={1.5} label={{ value: `${max}T`, position: 'right', fontSize: 9, fill: '#ED1C24' }} />
          <Line
            type="monotone" dataKey="tonnage"
            stroke={color} strokeWidth={2}
            dot={{ r: 2, fill: color }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Dashboard() {
  const [master, setMaster] = useState([])
  const [history, setHistory] = useState([])
  const [activeTab, setActiveTab] = useState('FC')
  const { date, setDate, shift, setShift, time, setTime } = useShift()

  useEffect(() => {
    setMaster(getInitialMaster())
    setHistory(getHistory())
    const handler = () => { setMaster(getInitialMaster()); setHistory(getHistory()) }
    window.addEventListener('ladle-updated', handler)
    return () => window.removeEventListener('ladle-updated', handler)
  }, [])

  const ladlesForTab = master.filter(l => l.type === activeTab)
  const overLimit    = master.filter(l => l.cumulativeTonnage >= getMaxThreshold(l.id)).length
  const inactive     = master.filter(l => !l.active).length
  const totalShots   = history.filter(h => h.date === date && h.shift === shift && h.time === time).length
  const activeLadles = master.filter(l => l.active).length

  // Usage bar chart: shots per ladle for current shift
  const usageData = master
    .filter(l => l.active)
    .map(l => {
      const shots = history
        .filter(h => h.date === date && h.shift === shift && h.time === time && h.ladleId === l.id)
        .reduce((s, h) => s + (h.shots || 0), 0)
      return { name: `#${l.id}`, shots, type: l.type }
    })
    .filter(d => d.shots > 0)

  return (
    <>
      <Header title="Dashboard" />
      <main className="page">
        <div className="page-header fade-up">
          <h1>Monitoring Center</h1>
          <p>Real-time ladle tonnage tracking for {date} — {shift} Shift / {time}</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className={`stat-card fade-up${overLimit > 0 ? ' danger' : ''}`}>
            <div className="stat-label">Over Limit</div>
            <div className="stat-value" style={{ color: overLimit > 0 ? 'var(--red)' : 'var(--green)' }}>
              {overLimit}
            </div>
            <div className="stat-sub">ladles exceeded threshold</div>
          </div>
          <div className="stat-card fade-up">
            <div className="stat-label">Active Ladles</div>
            <div className="stat-value">{activeLadles}</div>
            <div className="stat-sub">of {master.length} total</div>
          </div>
          <div className="stat-card fade-up">
            <div className="stat-label">Inactive</div>
            <div className="stat-value" style={{ color: inactive > 0 ? 'var(--yellow)' : 'inherit' }}>{inactive}</div>
            <div className="stat-sub">under maintenance</div>
          </div>
          <div className="stat-card fade-up">
            <div className="stat-label">Shift Entries</div>
            <div className="stat-value">{totalShots}</div>
            <div className="stat-sub">shots logged today</div>
          </div>
        </div>

        {/* Accumulated Tonnage Chart */}
        <div className="card section-gap fade-up" style={{ paddingBottom: 32 }}>
          <div className="card-title"><span className="dot" style={{ background: 'var(--red)' }} />Accumulated Tonnage (FC)</div>
          <div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={master.filter(l => l.type === 'FC' && l.active)} margin={{ top: 20, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="id" tickFormatter={id => `#${id}`} tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} label={{ value: 'Tonnage', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                  itemStyle={{ color: '#ED1C24', fontWeight: 600 }}
                  labelStyle={{ color: 'var(--text-muted)' }}
                  formatter={v => [`${Number(v).toFixed(2)} T`, 'Accumulated']}
                />
                <ReferenceLine y={getMaxThreshold(10)} stroke="#ED1C24" strokeDasharray="4 2" strokeWidth={1.5} label={{ value: `Max 600T`, position: 'top', fontSize: 11, fill: '#ED1C24' }} />
                <Bar dataKey="cumulativeTonnage" radius={[4, 4, 0, 0]}>
                  {master.filter(l => l.type === 'FC' && l.active).map((entry, index) => (
                    <Cell key={`cell-fc-${index}`} fill={entry.cumulativeTonnage >= getMaxThreshold(entry.id) ? '#ED1C24' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid-2col section-gap fade-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          <div className="card">
            <div className="card-title"><span className="dot" style={{ background: 'var(--orange)' }} />Accumulated Tonnage (FCD)</div>
            <div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={master.filter(l => l.type === 'FCD' && l.active)} margin={{ top: 20, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="id" tickFormatter={id => `#${id}`} tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} label={{ value: 'Tonnage', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    itemStyle={{ color: '#ED1C24', fontWeight: 600 }}
                    labelStyle={{ color: 'var(--text-muted)' }}
                    formatter={v => [`${Number(v).toFixed(2)} T`, 'Accumulated']}
                  />
                  <ReferenceLine y={getMaxThreshold(19)} stroke="#FF6B35" strokeDasharray="4 2" strokeWidth={1.5} label={{ value: `Max 500T`, position: 'top', fontSize: 11, fill: '#FF6B35' }} />
                  <Bar dataKey="cumulativeTonnage" radius={[4, 4, 0, 0]}>
                    {master.filter(l => l.type === 'FCD' && l.active).map((entry, index) => (
                      <Cell key={`cell-fcd-${index}`} fill={entry.cumulativeTonnage >= getMaxThreshold(entry.id) ? '#FF6B35' : '#3b82f6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Usage Bar Chart */}
          <div className="card">
            <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div><span className="dot" />Current Shift Usage</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: 11 }} />
                <select value={shift} onChange={e => setShift(e.target.value)} style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: 11 }}>
                  <option value="Red">Red</option><option value="White">White</option>
                </select>
                <select value={time} onChange={e => setTime(e.target.value)} style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: 11 }}>
                  <option value="Day">Day</option><option value="Night">Night</option>
                </select>
              </div>
            </div>
            {usageData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={usageData} margin={{ top: 20, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} label={{ value: 'Shots', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    itemStyle={{ color: '#ED1C24', fontWeight: 600 }}
                    labelStyle={{ color: 'var(--text-muted)' }}
                    formatter={v => [v, 'Shots']}
                  />
                  <Bar dataKey="shots" radius={[4, 4, 0, 0]}>
                    {usageData.map((d, i) => (
                      <Cell key={i} fill={d.type === 'FC' ? '#ED1C24' : '#FF6B35'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No usage recorded for this shift
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {['FC', 'FCD'].map(tab => (
            <button
              key={tab}
              id={`tab-${tab}`}
              className={`tab-btn${activeTab === tab ? ' active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab} Ladles ({LADLE_TYPES[tab].ids.length})
            </button>
          ))}
        </div>

        <div className="charts-grid">
          {ladlesForTab.map(ladle => (
            <LadleCard key={ladle.id} ladle={ladle} history={history} />
          ))}
        </div>
      </main>
    </>
  )
}
