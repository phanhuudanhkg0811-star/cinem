import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getToken, getUser } from '../../services/adminSession'
import { useAuth } from '../../hooks/useAuth'
import { authErrorMessage, isAuthEmail } from '../../utils/authForm'
import { STAFF_HOME, STAFF_ROLES } from '../../utils/staff'
import '../../styles/admin.css'

// Admins land in the admin shell; staff only have the gate check-in station (UC15).
function homeFor(role, from) {
  if (role === 'ROLE_ADMIN') {
    return from && (from.startsWith('/admin') || from.startsWith('/staff')) ? from : '/admin/dashboard'
  }
  return from && from.startsWith('/staff') ? from : STAFF_HOME
}

export function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user: authUser, login, logout } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const from = location.state?.from

  // A stored admin session only counts for admins: AdminRoute rejects anything else,
  // and staff pages read the in-memory session, so trusting it for staff would loop.
  const storedAdmin = getToken() && getUser()?.role === 'ROLE_ADMIN' ? getUser() : null
  const existing = authUser && STAFF_ROLES.includes(authUser.role) ? authUser : storedAdmin
  if (existing) {
    return <Navigate to={homeFor(existing.role, from)} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }
    if (!isAuthEmail(email)) {
      setError('Email không đúng định dạng.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const user = await login(email.trim(), password)
      if (!STAFF_ROLES.includes(user?.role)) {
        await logout()
        setError('Tài khoản này không có quyền truy cập trang quản trị.')
        return
      }
      navigate(homeFor(user.role, from), { replace: true })
    } catch (err) {
      setError(authErrorMessage(err, 'Đăng nhập thất bại.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={handleSubmit} noValidate>
        <div className="logo">
          <span className="logo-mark" aria-hidden="true" />
          Cinem
        </div>
        <h1>Đăng nhập quản trị</h1>
        <p className="admin-muted">Dành cho quản trị viên và nhân viên soát vé.</p>

        <label className="fld">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>
        <label className="fld">
          <span>Mật khẩu</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>

        {error && (
          <p className="fld-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-gold" disabled={busy}>
          {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>
    </div>
  )
}
