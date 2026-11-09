import { NavLink } from 'react-router-dom'

export function StaffNav() {
  return (
    <nav className="staff-nav" aria-label="Trạm nhân viên">
      <NavLink to="/staff/checkin">Soát vé</NavLink>
      <NavLink to="/staff/fnb">Giao bắp nước</NavLink>
    </nav>
  )
}
