import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Clapperboard,
  Tags,
  Armchair,
  CalendarDays,
  CreditCard,
  BadgePercent,
  PanelsTopLeft,
  Users,
  ScanLine,
  Popcorn,
  ChevronRight
} from 'lucide-react'
import '@fontsource-variable/inter'
import '../../styles/studio.css'
import { Icon } from '../common/Icons'
import { useAuth } from '../../hooks/useAuth'
import { getUser } from '../../services/adminSession'
import '../../styles/catalog.css'
import '../../styles/admin.css'

const links = [
  ['/admin/dashboard', 'Tổng quan', LayoutDashboard],
  ['/admin/movies', 'Phim', Clapperboard],
  ['/admin/rooms', 'Phòng chiếu', Armchair],
  ['/admin/showtimes', 'Lịch chiếu', CalendarDays],
  ['/admin/genres', 'Thể loại', Tags],
  ['/admin/pricing', 'Bảng giá', CreditCard],
  ['/admin/promotions', 'Khuyến mãi', BadgePercent],
  ['/admin/landing', 'Landing Page', PanelsTopLeft],
  ['/admin/users', 'Người dùng', Users],
  ['/staff/checkin', 'Soát vé', ScanLine],
  ['/staff/fnb', 'Giao bắp nước', Popcorn]
]
const shortcuts = ['movies', 'rooms', 'showtimes', 'checkin', 'users'].map((name) =>
  links.find(([url]) => url.endsWith('/' + name))
)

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

export function AdminLayout({ children }) {
  const navigate = useNavigate()
  const { logout, user: account } = useAuth()
  const user = children ? account : (getUser() ?? account)
  const { pathname } = useLocation()
  const staff = user?.role !== 'ROLE_ADMIN'
  const available = staff ? links.filter(([path]) => path.startsWith('/staff/')) : links
  const current = available.find(([path]) => path === pathname)
  const studio =
    shortcuts.includes(current) ||
    pathname === '/admin/dashboard' ||
    pathname === '/staff/fnb'
  const [loggingOut, setLoggingOut] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [theme, setTheme] = useState(() => {
    const initial = readTheme()
    document.documentElement.dataset.theme = initial
    return initial
  })

  useEffect(() => {
    if (!mobileNavOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen])

  const closeMobileNav = () => setMobileNavOpen(false)
  const roleLabel = staff ? 'Nhân viên' : 'Quản trị viên'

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
    <div className={studio ? 'admin-shell studio' : 'admin-shell'}>
      <aside className="admin-side">
        <div className="admin-side-top">
          <Link to="/" className="logo" aria-label="Cinem Admin" onClick={closeMobileNav}>
            {studio ? (
              <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="19" fill="var(--studio-ink)" />
                <g fill="var(--surface)">
                  <circle cx="20" cy="20" r="3" />
                  {[0, 1, 2, 3, 4].map((i) => (
                    <circle key={i} transform={'rotate(' + 72 * i + ' 20 20)'} cx="20" cy="9.5" r="5.1" />
                  ))}
                </g>
              </svg>
            ) : (
              <span className="logo-mark" aria-hidden="true" />
            )}
            Cinem
          </Link>
          <div className="admin-mobile-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng/tối"
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} />
            </button>
            <button
              type="button"
              className={`icon-btn admin-menu-toggle ${mobileNavOpen ? 'is-open' : ''}`}
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Đóng menu quản trị' : 'Mở menu quản trị'}
            >
              <Icon name={mobileNavOpen ? 'x' : 'menu'} />
            </button>
          </div>
        </div>

        <div className={`admin-side-drawer ${mobileNavOpen ? 'is-open' : ''}`}>
          <div className="admin-drawer-user">
            <Icon name="user" />
            <span>{user?.fullName || user?.email}</span>
            <small>{roleLabel}</small>
          </div>

          <nav
            className="admin-nav"
            aria-label={staff ? 'Trạm nhân viên' : 'Quản trị'}
            onClick={closeMobileNav}
          >
            {available.map(([path, label, Symbol]) => (
              <NavLink key={path} to={path}>
                <Symbol size={19} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="admin-side-footer">
            {children && !staff && (
              <Link to="/admin" className="admin-back">
                Trang quản trị
              </Link>
            )}
            <Link to="/" className="admin-back" onClick={closeMobileNav}>
              Trang chủ
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm admin-drawer-logout"
              onClick={() => {
                closeMobileNav()
                handleLogout()
              }}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      {studio && (
        <nav className="studio-dock" aria-label="Truy cập nhanh">
          {(staff ? available : shortcuts).map(([path, label, Symbol]) => (
            <NavLink key={path} to={path}>
              <Symbol size={20} />
              {path === '/admin/rooms' ? 'Phòng' : label}
            </NavLink>
          ))}
        </nav>
      )}
      {mobileNavOpen && <div className="admin-drawer-backdrop" aria-hidden="true" onClick={closeMobileNav} />}

      <div className="admin-main">
        <header className="admin-header">
          {studio && (
            <div className="studio-path">
              {pathname.startsWith('/staff/') ? 'Vận hành' : 'Quản lý rạp'} <ChevronRight size={15} />
              <strong>{current?.[1]}</strong>
            </div>
          )}
          <div className="admin-user">
            <Icon name="user" />
            <span>{user?.fullName || user?.email}</span>
            <small>{roleLabel}</small>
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
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <div className="admin-content">{children ?? <Outlet />}</div>
      </div>
    </div>
  )
}
