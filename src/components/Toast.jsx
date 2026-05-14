import { useState, useEffect, useCallback } from 'react'

let addToast

export function ToastProvider() {
  const [toasts, setToasts] = useState([])

  addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
  }, [])

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  )
}

export function toast(message, type = 'info', duration = 3000) {
  if (addToast) addToast(message, type, duration)
}
