import { createContext, useContext, useState } from 'react'
import { todayISO } from '../utils/ladleLogic'

const ShiftContext = createContext(null)

export function ShiftProvider({ children }) {
  const [date, setDate] = useState(todayISO())
  const [shift, setShift] = useState('Red')   // 'Red' | 'White'
  const [time, setTime] = useState('Day')      // 'Day' | 'Night'

  return (
    <ShiftContext.Provider value={{ date, setDate, shift, setShift, time, setTime }}>
      {children}
    </ShiftContext.Provider>
  )
}

export function useShift() {
  return useContext(ShiftContext)
}
