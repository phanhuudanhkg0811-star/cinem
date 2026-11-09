import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getToken, getUser, login, logout } from '../../services/adminSession'
import '../../styles/admin.css'

const ALLOWED_ROLES = ['ROLE_ADMIN', 'ROLE_STAFF']

export function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const existing = getUser()
  if (getToken() && existing && ALLOWED_ROLES.includes(existing.role)) {
    return <Navigate to="/admin/dashboard" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await login(email.trim(), password)
      if (!ALLOWED_ROLES.includes(user?.role)) {
        logout()
        setError('Tài khoản này không có quyền truy cập trang quản trị.')
        return
      }
      const from = location.state?.from
      navigate(from && from.startsWith('/admin') ? from : '/admin/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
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
        <p className="admin-muted">Dành cho quản lý rạp và quản trị viên.</p>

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
