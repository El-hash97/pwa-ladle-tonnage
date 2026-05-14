import { useShift } from '../context/ShiftContext'

export default function Header({ title }) {
  return (
    <header className="header">
      <span className="header-title">{title}</span>
    </header>
  )
}
