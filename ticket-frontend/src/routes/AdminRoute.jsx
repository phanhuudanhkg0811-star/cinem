import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getToken, getUser } from '../services/adminSession'
import { useAuth } from '../hooks/useAuth'
import { getAccessToken } from '../api/client'
import { writeAdminSession } from '../services/adminSessionStorage'

const ALLOWED_ROLES = ['ROLE_ADMIN']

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
    // A restored cookie can also be session-only. Never turn this bridge
    // into persistent local storage; the server owns the user's choice.
    writeAdminSession({ accessToken: token, user: authUser }, false)
  }

  return <Outlet />
}
