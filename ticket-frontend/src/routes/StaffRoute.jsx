import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { STAFF_ROLES } from '../utils/staff'

/**
 * Guards /staff/* pages (UC15). Uses the in-memory AuthContext session, which is
 * restored from the refresh cookie on reload, so it waits for that restore first.
 */
export function StaffRoute() {
  const location = useLocation()
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="staff-gate-loading" role="status">
        Đang kiểm tra phiên đăng nhập...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (!STAFF_ROLES.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
