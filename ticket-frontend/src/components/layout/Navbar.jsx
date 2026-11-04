import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { useAuth } from '../../hooks/useAuth'

export function Navbar({ onOpenSearch, onOpenFnb, solid = false }) {
  const { user, isAuthenticated, logout } = useAuth()
  const [isScrolled, setIsScrolled] = useState(false)
  const [theme, setTheme] = useState(() => {
    try {
      return (
        localStorage.getItem('cinem-theme') ||
        (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      )
    } catch {
      return 'dark'
    }
  })
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('cinem-theme', theme)
    } catch {
      // ignore
    }
  }, [theme])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > window.innerHeight * 0.9)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return (
    <>
      <header className={`nav ${isScrolled || solid ? 'scrolled' : ''}`} id="nav">
        <div className="wrap nav-in">
          <Link to="/" className="logo" aria-label="Cinem — trang chủ">
            <span className="logo-mark" aria-hidden="true" />
            Cinem
          </Link>

          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-label="Tìm phim hoặc rạp"
          >
            <Icon name="search" />
            <span>Tìm phim, rạp gần bạn</span>
            <kbd>Ctrl K</kbd>
          </button>

          <div className="nav-actions">
            <Link to="/movies" className="btn btn-ghost btn-sm hide-m">
              <Icon name="play" />
              <span className="label">Phim</span>
            </Link>

            <a href="/#dat-ve" className="btn btn-gold btn-sm hide-m">
              <Icon name="ticket" />
              <span className="label">Đặt vé nhanh</span>
            </a>

            <button
              type="button"
              className="btn btn-ghost btn-sm hide-m"
              onClick={onOpenFnb}
            >
              <Icon name="popcorn" />
              <span className="label">Bắp nước</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              id="themeBtn"
              onClick={toggleTheme}
              aria-label="Đổi giao diện sáng/tối"
            >
              <Icon name="moon" className="ico theme-ico-moon" />
              <Icon name="sun" className="ico theme-ico-sun" />
            </button>

            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  className="btn btn-ghost btn-sm hide-m"
                  style={{ cursor: 'default', gap: 8 }}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Icon name="user" />
                  )}
                  <span style={{ fontSize: 13 }}>{user.fullName.split(' ').slice(-1)[0]}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: 'var(--gold)',
                      background: 'rgba(229, 169, 60, 0.15)',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}
                  >
                    {user.loyalty?.points || 0} PTS
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn hide-m"
                  onClick={logout}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                >
                  <Icon name="x" />
                </button>
              </div>
            ) : (
              <Link to="/auth/login" className="btn btn-ghost btn-sm hide-m">
                <Icon name="user" />
                <span className="label">Đăng nhập</span>
              </Link>
            )}

            <button
              type="button"
              className="icon-btn nav-burger"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Mở menu"
              aria-expanded={mobileMenuOpen}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <nav
        className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}
        id="mobileMenu"
        aria-label="Menu di động"
      >
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setMobileMenuOpen(false)
            onOpenSearch()
          }}
        >
          <Icon name="search" />
          <span>Tìm phim, rạp</span>
        </button>

        <Link to="/movies" className="btn btn-ghost" onClick={() => setMobileMenuOpen(false)}>
          <Icon name="play" />
          <span>Danh sách phim</span>
        </Link>

        <a
          href="/#dat-ve"
          className="btn btn-gold"
          onClick={() => setMobileMenuOpen(false)}
        >
          <Icon name="ticket" />
          <span>Đặt vé nhanh</span>
        </a>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setMobileMenuOpen(false)
            onOpenFnb()
          }}
        >
          <Icon name="popcorn" />
          <span>Đặt bắp nước</span>
        </button>

        {isAuthenticated ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setMobileMenuOpen(false)
              logout()
            }}
          >
            <Icon name="user" />
            <span>Đăng xuất ({user.fullName})</span>
          </button>
        ) : (
          <Link
            to="/auth/login"
            className="btn btn-ghost"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Icon name="user" />
            <span>Đăng nhập</span>
          </Link>
        )}
      </nav>
    </>
  )
}
