import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { ProfileModal } from '../common/ProfileModal'
import { useAuth } from '../../hooks/useAuth'
import { STAFF_HOME, STAFF_ROLES } from '../../utils/staff'

export function Navbar({ onOpenSearch, onOpenFnb, solid = false }) {
  const { user, isAuthenticated, logout } = useAuth()
  const canCheckin = STAFF_ROLES.includes(user?.role)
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
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false)
      }
    }
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isDropdownOpen])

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
            aria-label="Tìm phim"
          >
            <Icon name="search" />
            <span>Tìm phim, suất chiếu...</span>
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
              <span className="label">Đặt bắp nước</span>
            </button>

            {canCheckin && (
              <Link to={STAFF_HOME} className="btn btn-ghost btn-sm hide-m">
                <Icon name="shield-check" />
                <span className="label">Soát vé</span>
              </Link>
            )}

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
              <div ref={dropdownRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm hide-m"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="true"
                  style={{
                    gap: 8,
                    padding: '4px 10px 4px 6px',
                    borderRadius: 99,
                    border: isDropdownOpen ? '1px solid var(--gold)' : '1px solid var(--line)',
                    background: isDropdownOpen ? 'rgba(229, 169, 60, 0.1)' : 'transparent',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer'
                  }}
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || 'User'}
                      style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.target.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        background: 'rgba(229, 169, 60, 0.2)',
                        color: 'var(--gold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 700
                      }}
                    >
                      {(user?.fullName || user?.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span style={{ fontSize: 13, fontWeight: 600 }}>
                    {(user?.fullName || user?.email || 'User').split(' ').slice(-1)[0]}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: 'var(--gold)',
                      background: 'rgba(229, 169, 60, 0.15)',
                      padding: '2px 6px',
                      borderRadius: 99
                    }}
                  >
                    {user?.loyalty?.tier ? `${user.loyalty.tier} • ` : ''}
                    {(user?.loyalty?.points ?? 0).toLocaleString('vi-VN')} PTS
                  </span>
                  <Icon
                    name="chevron-down"
                    style={{
                      width: 14,
                      height: 14,
                      transform: isDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                      opacity: 0.7
                    }}
                  />
                </button>

                {isDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: 240,
                      background: 'var(--surface)',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                      border: '1px solid var(--line)',
                      borderRadius: 14,
                      boxShadow: '0 16px 36px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.05)',
                      padding: '8px',
                      zIndex: 1000,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}
                  >
                    {/* User quick info */}
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'color-mix(in srgb, var(--text) 4%, transparent)',
                        border: '1px solid var(--line)',
                        marginBottom: 4
                      }}
                    >
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: 'var(--text)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {user?.fullName || 'Thành viên'}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: 2
                        }}
                      >
                        {user?.email}
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 11
                        }}
                      >
                        <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                          {user?.role === 'ROLE_ADMIN'
                            ? 'Quản trị viên (Admin)'
                            : user?.role === 'ROLE_STAFF'
                            ? 'Nhân viên (Staff)'
                            : user?.loyalty?.tier
                            ? `Hội viên ${user.loyalty.tier}`
                            : 'Cinem Member'}
                        </span>
                        <span style={{ color: 'var(--gold)', fontWeight: 700 }}>
                          {(user?.loyalty?.points ?? 0).toLocaleString('vi-VN')} điểm
                        </span>
                      </div>
                    </div>

                    {/* Admin Dashboard Link */}
                    {user?.role === 'ROLE_ADMIN' && (
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setIsDropdownOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid rgba(229, 169, 60, 0.4)',
                          background: 'rgba(229, 169, 60, 0.12)',
                          color: 'var(--gold, #e5a93c)',
                          fontSize: 13,
                          fontWeight: 600,
                          textDecoration: 'none',
                          marginBottom: 4,
                          boxSizing: 'border-box',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(229, 169, 60, 0.22)'
                          e.currentTarget.style.borderColor = 'var(--gold, #e5a93c)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(229, 169, 60, 0.12)'
                          e.currentTarget.style.borderColor = 'rgba(229, 169, 60, 0.4)'
                        }}
                      >
                        <Icon name="dashboard" style={{ width: 16, height: 16, color: 'var(--gold)' }} />
                        <span>Trang Quản trị Admin</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: 'var(--gold, #e5a93c)',
                            color: '#121316',
                            letterSpacing: '0.5px'
                          }}
                        >
                          ADMIN
                        </span>
                      </Link>
                    )}

                    {/* Staff Ticket Checkin Link */}
                    {canCheckin && (
                      <Link
                        to={STAFF_HOME}
                        onClick={() => setIsDropdownOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid rgba(59, 130, 246, 0.4)',
                          background: 'rgba(59, 130, 246, 0.12)',
                          color: '#60a5fa',
                          fontSize: 13,
                          fontWeight: 600,
                          textDecoration: 'none',
                          marginBottom: 4,
                          boxSizing: 'border-box',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.22)'
                          e.currentTarget.style.borderColor = '#60a5fa'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(59, 130, 246, 0.12)'
                          e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.4)'
                        }}
                      >
                        <Icon name="shield-check" style={{ width: 16, height: 16, color: '#60a5fa' }} />
                        <span>Trạm Soát Vé Staff</span>
                        <span
                          style={{
                            marginLeft: 'auto',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: '#3b82f6',
                            color: '#fff',
                            letterSpacing: '0.5px'
                          }}
                        >
                          STAFF
                        </span>
                      </Link>
                    )}

                    {/* Vé của tôi & Lịch sử đặt vé */}
                    <Link
                      to="/my-tickets"
                      onClick={() => setIsDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: 'transparent',
                        color: 'var(--text)',
                        fontSize: 13,
                        fontWeight: 500,
                        textDecoration: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxSizing: 'border-box',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--text) 7%, transparent)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <Icon name="ticket" style={{ width: 16, height: 16, color: 'var(--gold)' }} />
                      <span>Vé của tôi & Lịch sử</span>
                    </Link>

                    {/* Đơn bắp nước của tôi */}
                    <Link
                      to="/my-tickets?tab=fnb"
                      onClick={() => setIsDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: 'transparent',
                        color: 'var(--text)',
                        fontSize: 13,
                        fontWeight: 500,
                        textDecoration: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxSizing: 'border-box',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--text) 7%, transparent)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <Icon name="popcorn" style={{ width: 16, height: 16, color: 'var(--gold)' }} />
                      <span>Đơn bắp nước của tôi</span>
                    </Link>

                    {/* Thành viên & Điểm thưởng (UC10) */}
                    <Link
                      to="/member"
                      onClick={() => setIsDropdownOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: 'transparent',
                        color: 'var(--text)',
                        fontSize: 13,
                        fontWeight: 500,
                        textDecoration: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        boxSizing: 'border-box',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--text) 7%, transparent)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Icon name="award" style={{ width: 16, height: 16, color: 'var(--gold)' }} />
                        <span>Thành viên & Điểm</span>
                      </div>
                    </Link>

                    {/* Chỉnh sửa hồ sơ item */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false)
                        setIsProfileModalOpen(true)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text)',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'color-mix(in srgb, var(--text) 7%, transparent)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <Icon name="edit" style={{ width: 16, height: 16, color: 'var(--gold)' }} />
                      <span>Chỉnh sửa hồ sơ</span>
                    </button>

                    <div style={{ height: 1, background: 'var(--line)', margin: '2px 0' }} />

                    {/* Đăng xuất item */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false)
                        logout()
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: 'none',
                        background: 'transparent',
                        color: '#ef4444',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <Icon name="log-out" style={{ width: 16, height: 16, color: '#ef4444' }} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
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
          <span>Tìm phim</span>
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
          <>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: 'color-mix(in srgb, var(--text) 4%, transparent)',
                border: '1px solid var(--line)',
                marginBottom: 6
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
                {user?.fullName || 'Thành viên'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                {user?.email} •{' '}
                <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
                  {user?.role === 'ROLE_ADMIN'
                    ? 'Admin'
                    : user?.role === 'ROLE_STAFF'
                    ? 'Staff'
                    : `${user?.loyalty?.tier ? user.loyalty.tier + ' • ' : ''}${(user?.loyalty?.points ?? 0).toLocaleString('vi-VN')} PTS`}
                </span>
              </div>
            </div>

            {canCheckin && (
              <Link to={STAFF_HOME} className="btn btn-ghost" onClick={() => setMobileMenuOpen(false)}>
                <Icon name="shield-check" />
                <span>Trạm soát vé</span>
              </Link>
            )}

            {user?.role === 'ROLE_ADMIN' && (
              <Link to="/admin/dashboard" className="btn btn-ghost" onClick={() => setMobileMenuOpen(false)}>
                <Icon name="dashboard" />
                <span>Trang quản trị</span>
              </Link>
            )}

            <Link
              to="/my-tickets"
              className="btn btn-ghost"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icon name="ticket" />
              <span>Vé của tôi & Lịch sử</span>
            </Link>

            <Link
              to="/my-tickets?tab=fnb"
              className="btn btn-ghost"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icon name="popcorn" />
              <span>Đơn bắp nước của tôi</span>
            </Link>

            <Link
              to="/member"
              className="btn btn-ghost"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icon name="award" />
              <span>Thành viên &amp; Điểm</span>
            </Link>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setMobileMenuOpen(false)
                setIsProfileModalOpen(true)
              }}
            >
              <Icon name="edit" />
              <span>Chỉnh sửa hồ sơ</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              style={{ color: '#ef4444' }}
              onClick={() => {
                setMobileMenuOpen(false)
                logout()
              }}
            >
              <Icon name="log-out" />
              <span>Đăng xuất</span>
            </button>
          </>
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

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  )
}

