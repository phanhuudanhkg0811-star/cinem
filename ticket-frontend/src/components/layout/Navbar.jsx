import { useState, useEffect } from 'react'
import { Icon } from '../common/Icons'

export function Navbar({ onOpenSearch, onOpenFnb, onOpenLogin }) {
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
      <header className={`nav ${isScrolled ? 'scrolled' : ''}`} id="nav">
        <div className="wrap nav-in">
          <a href="#top" className="logo" aria-label="Cinem — trang chủ">
            <span className="logo-mark" aria-hidden="true" />
            Cinem
          </a>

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
            <a href="#dat-ve" className="btn btn-gold btn-sm hide-m">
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

            <button
              type="button"
              className="btn btn-ghost btn-sm hide-m"
              onClick={onOpenLogin}
            >
              <Icon name="user" />
              <span className="label">Đăng nhập</span>
            </button>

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

        <a
          href="#dat-ve"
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

        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setMobileMenuOpen(false)
            onOpenLogin()
          }}
        >
          <Icon name="user" />
          <span>Đăng nhập</span>
        </button>
      </nav>
    </>
  )
}

