// ── Ladle Constants ──────────────────────────────────────────────
export const LADLE_TYPES = {
  FC: {
    ids: [10, 11, 12, 13, 14, 15, 16, 17, 18],
    weightPerShot: 1.27,   // Tons
    maxThreshold: 600,     // Tons
    label: 'FC',
    color: '#ED1C24',
  },
  FCD: {
    ids: [19, 20, 21],
    weightPerShot: 0.8,    // Tons
    maxThreshold: 500,     // Tons
    label: 'FCD',
    color: '#FF6B35',
  },
}

export const ALL_LADLE_IDS = [
  ...LADLE_TYPES.FC.ids,
  ...LADLE_TYPES.FCD.ids,
]

export function getLadleType(ladleId) {
  if (LADLE_TYPES.FC.ids.includes(Number(ladleId))) return 'FC'
  if (LADLE_TYPES.FCD.ids.includes(Number(ladleId))) return 'FCD'
  return null
}

export function getWeightPerShot(ladleId) {
  const type = getLadleType(ladleId)
  return type ? LADLE_TYPES[type].weightPerShot : 0
}

export function getMaxThreshold(ladleId) {
  const type = getLadleType(ladleId)
  return type ? LADLE_TYPES[type].maxThreshold : 0
}

export function calcTonnage(shots, ladleId) {
  return Number((shots * getWeightPerShot(ladleId)).toFixed(3))
}

export function isOverLimit(cumulative, ladleId) {
  return cumulative >= getMaxThreshold(ladleId)
}

export function getStatusColor(cumulative, ladleId) {
  const max = getMaxThreshold(ladleId)
  const pct = cumulative / max
  if (pct >= 1) return '#ED1C24'
  if (pct >= 0.85) return '#FF6B35'
  if (pct >= 0.7) return '#FFD600'
  return '#4CAF50'
}

// ── LocalStorage Helpers ─────────────────────────────────────────
const KEYS = {
  MASTER: 'ladle_master',
  HISTORY: 'shot_history',
}

export function getInitialMaster() {
  const stored = localStorage.getItem(KEYS.MASTER)
  if (stored) return JSON.parse(stored)

  // Bootstrap with defaults
  const master = ALL_LADLE_IDS.map(id => ({
    id,
    type: getLadleType(id),
    active: true,
    remark: '',
    cumulativeTonnage: 0,
    initialTonnage: 0,
  }))
  localStorage.setItem(KEYS.MASTER, JSON.stringify(master))
  return master
}

export function saveMaster(master) {
  localStorage.setItem(KEYS.MASTER, JSON.stringify(master))
}

export function getHistory() {
  const stored = localStorage.getItem(KEYS.HISTORY)
  return stored ? JSON.parse(stored) : []
}

export function saveHistory(history) {
  localStorage.setItem(KEYS.HISTORY, JSON.stringify(history))
}

export function exportData() {
  const data = {
    exportedAt: new Date().toISOString(),
    ladle_master: JSON.parse(localStorage.getItem(KEYS.MASTER) || '[]'),
    shot_history: JSON.parse(localStorage.getItem(KEYS.HISTORY) || '[]'),
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ladle-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importData(json) {
  try {
    const data = typeof json === 'string' ? JSON.parse(json) : json
    if (data.ladle_master) localStorage.setItem(KEYS.MASTER, JSON.stringify(data.ladle_master))
    if (data.shot_history) localStorage.setItem(KEYS.HISTORY, JSON.stringify(data.shot_history))
    return true
  } catch {
    return false
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}
