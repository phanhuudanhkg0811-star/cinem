import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getToken, getUser } from '../services/adminSession'
import { useAuth } from '../hooks/useAuth'
import { getAccessToken } from '../api/client'

const ALLOWED_ROLES = ['ROLE_ADMIN', 'ROLE_STAFF']

export function AdminRoute() {
  const location = useLocation()
  const { user: authUser } = useAuth()
  const sessionUser = getUser()
  const user = sessionUser || authUser
  const token = getToken() || getAccessToken()

  if (!token || !user || !ALLOWED_ROLES.includes(user.role)) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (!sessionUser && authUser && ALLOWED_ROLES.includes(authUser.role) && token) {
    try {
      localStorage.setItem(
        'cinem_admin_session',
        JSON.stringify({
          accessToken: token,
          user: authUser
        })
      )
    } catch {
      // ignore
    }
  }

  return <Outlet />
}
