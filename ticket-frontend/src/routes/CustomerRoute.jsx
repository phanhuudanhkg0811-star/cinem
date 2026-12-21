import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * Guards authenticated customer routes (e.g. /member). Waits for AuthContext
 * silent refresh cookie restoration before redirecting unauthenticated visitors
 * to /auth/login so logged-in users stay on /member after a page reload.
 */
export function CustomerRoute() {
  const location = useLocation()
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div
        className="state-box"
        role="status"
        style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}
      >
        Đang kiểm tra phiên đăng nhập...
      </div>
    )
  }

  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/auth/login" replace state={{ from }} />
  }

  return <Outlet />
}
