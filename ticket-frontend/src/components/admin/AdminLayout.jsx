import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { useAuth } from '../../hooks/useAuth'
import { getUser } from '../../services/adminSession'
import '../../styles/catalog.css'
import '../../styles/admin.css'

function readTheme() {
  try {
    return (
      localStorage.getItem('cinem-theme') ||
      (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    )
  } catch {
    return 'dark'
  }
}

export function AdminLayout() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const user = getUser()
  const [loggingOut, setLoggingOut] = useState(false)
  const [theme, setTheme] = useState(() => {
    const initial = readTheme()
    document.documentElement.dataset.theme = initial
    return initial
  })

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('cinem-theme', next)
    } catch {
      // ignore
    }
    setTheme(next)
  }

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
    } catch {
      // Always leave the protected area even if the server is unavailable.
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link to="/" className="logo" aria-label="Cinem Admin">
          <span className="logo-mark" aria-hidden="true" />
          Cinem
        </Link>
        <nav className="admin-nav" aria-label="Quản trị">
          <NavLink to="/admin/dashboard">
            <Icon name="dashboard" />
            <span>Tổng quan</span>
          </NavLink>
          <NavLink to="/admin/movies">
            <Icon name="ticket" />
            <span>Phim</span>
          </NavLink>
          <NavLink to="/admin/genres">
            <Icon name="sparkles" />
            <span>Thể loại</span>
          </NavLink>
          <NavLink to="/admin/rooms">
            <Icon name="pin" />
            <span>Phòng chiếu</span>
          </NavLink>
          <NavLink to="/admin/showtimes">
            <Icon name="calendar" />
            <span>Lịch chiếu</span>
          </NavLink>
          <NavLink to="/admin/pricing">
            <Icon name="credit-card" />
            <span>Bảng giá</span>
          </NavLink>
          <NavLink to="/admin/promotions">
            <Icon name="tag" />
            <span>Khuyến mãi</span>
          </NavLink>
          <NavLink to="/admin/landing">
            <Icon name="sparkles" />
            <span>Landing Page</span>
          </NavLink>
          <NavLink to="/admin/users">
            <Icon name="user" />
            <span>Người dùng</span>
          </NavLink>
          <NavLink to="/staff/checkin">
            <Icon name="shield-check" />
            <span>Soát vé</span>
          </NavLink>
          <NavLink to="/staff/fnb">
            <Icon name="shield-check" />
            <span>Giao bắp nước</span>
          </NavLink>
        </nav>
        <Link to="/" className="admin-back">
          Về trang khách hàng
        </Link>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-user">
            <Icon name="user" />
            <span>{user?.fullName || user?.email}</span>
            <small>{user?.role === 'ROLE_ADMIN' ? 'Quản trị viên' : 'Quản lý rạp'}</small>
          </div>
          <div className="admin-header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng/tối"
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout} disabled={loggingOut}>
              Đăng xuất
            </button>
          </div>
        </header>
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
