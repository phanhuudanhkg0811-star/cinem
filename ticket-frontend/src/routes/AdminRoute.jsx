import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getToken, getUser } from '../services/adminSession'

const ALLOWED_ROLES = ['ROLE_ADMIN', 'ROLE_STAFF']

export function AdminRoute() {
  const location = useLocation()
  const user = getUser()
  if (!getToken() || !user || !ALLOWED_ROLES.includes(user.role)) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
