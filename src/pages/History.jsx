import { useState, useEffect, useMemo } from 'react'
import Header from '../components/Header'
import { getHistory, formatDate } from '../utils/ladleLogic'
import { Search, Filter, Trash2 } from 'lucide-react'

export default function History() {
  const [history, setHistory] = useState([])
  const [searchDate, setSearchDate] = useState('')
  const [searchLadle, setSearchLadle] = useState('')
  const [filterShift, setFilterShift] = useState('')

  useEffect(() => {
    setHistory(getHistory())
    const handler = () => setHistory(getHistory())
    window.addEventListener('ladle-updated', handler)
    return () => window.removeEventListener('ladle-updated', handler)
  }, [])

  const filtered = useMemo(() => {
    return history.filter(h => {
      const matchDate  = !searchDate  || h.date === searchDate
      const matchLadle = !searchLadle || String(h.ladleId).includes(searchLadle)
      const matchShift = !filterShift || h.shift === filterShift
      return matchDate && matchLadle && matchShift
    })
  }, [history, searchDate, searchLadle, filterShift])

  return (
    <>
      <Header title="History" />
      <main className="page">
        <div className="page-header fade-up">
          <h1>Audit Trail</h1>
          <p>Complete log of all shot entries. Total records: {history.length}</p>
        </div>

        {/* Filters */}
        <div className="filter-bar fade-up">
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input
              id="history-search-ladle"
              type="text"
              className="form-input"
              style={{ paddingLeft: 32, width: 160 }}
              placeholder="Ladle ID..."
              value={searchLadle}
              onChange={e => setSearchLadle(e.target.value)}
            />
          </div>

          <input
            id="history-filter-date"
            type="date"
            className="date-input"
            value={searchDate}
            onChange={e => setSearchDate(e.target.value)}
          />

          <div className="toggle-group">
            {['', 'Red', 'White'].map(s => (
              <button
                key={s}
                className={`toggle-btn${filterShift === s ? ' active' : ''}`}
                onClick={() => setFilterShift(s)}
              >
                {s === '' ? 'All Shifts' : s}
              </button>
            ))}
          </div>

          {(searchDate || searchLadle || filterShift) && (
            <button
              id="clear-history-filters"
              className="btn btn-secondary btn-sm"
              onClick={() => { setSearchDate(''); setSearchLadle(''); setFilterShift('') }}
            >
              <Trash2 size={12} /> Clear Filters
            </button>
          )}

          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {filtered.length} of {history.length} records
          </span>
        </div>

        {/* Table */}
        <div className="card fade-up">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <Search size={48} />
              <p>No records found.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Shift</th>
                    <th>Time</th>
                    <th>Ladle ID</th>
                    <th>Shots</th>
                    <th>Added (T)</th>
                    <th>Cumulative (T)</th>
                    <th>Logged At</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((h, i) => (
                    <tr key={h.id || i}>
                      <td style={{ color: 'var(--text-dim)', fontSize: 11 }}>{history.indexOf(h) + 1}</td>
                      <td>{formatDate(h.date)}</td>
                      <td>
                        <span style={{
                          padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700,
                          background: h.shift === 'Red' ? 'rgba(237,28,36,0.15)' : 'rgba(255,255,255,0.07)',
                          color: h.shift === 'Red' ? 'var(--red)' : 'var(--text)',
                        }}>
                          {h.shift}
                        </span>
                      </td>
                      <td>{h.time}</td>
                      <td style={{ fontWeight: 700 }}>#{h.ladleId}</td>
                      <td>{h.shots}</td>
                      <td style={{ color: 'var(--green)' }}>+{(h.addedTonnage || 0).toFixed(3)}</td>
                      <td style={{ fontWeight: 700 }}>{(h.cumulativeAfter || 0).toFixed(3)}</td>
                      <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {h.timestamp ? new Date(h.timestamp).toLocaleTimeString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
