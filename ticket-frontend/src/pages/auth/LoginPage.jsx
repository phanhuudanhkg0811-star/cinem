import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GoogleAuthButton } from '../../components/common/GoogleAuthButton'
import { authErrorMessage, isAuthEmail } from '../../utils/authForm'
import { Icon } from '../../components/common/Icons'
import { useAuth } from '../../hooks/useAuth'
import { STAFF_HOME } from '../../utils/staff'

function loginDestination(from) {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || /^\/auth/i.test(from)) return '/'
  try {
    const url = new URL(from, window.location.origin)
    const path = decodeURIComponent(url.pathname)
    if (url.origin !== window.location.origin || path.startsWith('//') || path.includes('\\') || /^\/auth/i.test(path)) {
      return '/'
    }
    return url.pathname + url.search + url.hash
  } catch {
    return '/'
  }
}

export function LoginPage() {
  const navigate = useNavigate()
  const { state } = useLocation()
  const returnTo = loginDestination(state?.from)
  const finishLogin = useCallback((user) => {
    navigate(user?.role === 'ROLE_STAFF' ? STAFF_HOME : returnTo, { replace: true })
  }, [navigate, returnTo])
  const { login, loginWithGoogle } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [invalidEmail, setInvalidEmail] = useState(false)

  const handleGoogleCredential = useCallback(async (credential) => {
    setIsLoading(true)
    setErrorMsg('')
    setInvalidEmail(false)
    try {
      const user = await loginWithGoogle(credential)
      finishLogin(user)
    } catch (error) {
      setErrorMsg(authErrorMessage(error, 'Đăng nhập Google thất bại. Vui lòng thử lại.', { showApiMessage: false }))
    } finally {
      setIsLoading(false)
    }
  }, [loginWithGoogle, finishLogin])

  const handleStandardLogin = async (e) => {
    e.preventDefault()
    setInvalidEmail(false)
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }

    if (!isAuthEmail(email)) {
      setInvalidEmail(true)
      setErrorMsg('Email không đúng định dạng.')
      e.currentTarget.elements.namedItem('loginEmail')?.focus()
      return
    }

    setIsLoading(true)
    setErrorMsg('')

    try {
      const user = await login(email.trim(), password, rememberMe)
      finishLogin(user)
    } catch (err) {
      setErrorMsg(authErrorMessage(err, 'Email hoặc mật khẩu không chính xác.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {/* Visual Showcase (Left) */}
      <div className="auth-visual">
        <div
          className="auth-visual-bg"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=1600&auto=format&fit=crop')"
          }}
        />
        <div className="auth-visual-shade" />

        <div className="auth-visual-content">
          {/* Logo & Brand */}
          <Link to="/" className="logo" style={{ color: '#fff' }}>
            <span className="logo-mark" aria-hidden="true" />
            <span>Cinem</span>
          </Link>

          {/* Center Showcase */}
          <div className="animated-card-float" style={{ maxWidth: 460 }}>
            <span className="pill pill-star" style={{ marginBottom: 14 }}>
              <Icon name="crown" />
              <span>Cinem Privilege Club</span>
            </span>

            <h1
              style={{
                font: '900 clamp(36px, 4vw, 56px)/1 var(--display)',
                textTransform: 'uppercase',
                marginBottom: 16
              }}
            >
              Trải Nghiệm Điện Ảnh Thượng Lưu
            </h1>

            <p style={{ color: 'rgba(249, 250, 251, 0.8)', fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>
              Đăng nhập để tích điểm khi đặt vé, theo dõi hạng thành viên và đổi điểm lấy voucher ưu đãi.
            </p>

            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: 'var(--gold)' }}>
                  <Icon name="check" />
                </span>
                <span style={{ fontSize: 14 }}>Mọi hạng đều tích điểm từ 5% số tiền thực trả</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: 'var(--gold)' }}>
                  <Icon name="star" />
                </span>
                <span style={{ fontSize: 14 }}>Lên hạng Gold từ 150 điểm</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: 'var(--gold)' }}>
                  <Icon name="sparkles" />
                </span>
                <span style={{ fontSize: 14 }}>Lên hạng Platinum từ 500 điểm</span>
              </div>
            </div>
          </div>

          {/* Quote */}
          <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.15)', paddingTop: 16 }}>
            <p style={{ fontStyle: 'italic', fontSize: 13, color: 'rgba(249, 250, 251, 0.7)' }}>
              &ldquo;Điện ảnh không chỉ là xem, đó là sống trong từng khoảnh khắc cảm xúc.&rdquo;
            </p>
          </div>
        </div>
      </div>

      {/* Form Container (Right) */}
      <div className="auth-form-side">
        <div className="auth-card auth-form-card-enter">
          <div style={{ marginBottom: 24 }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: 'var(--muted)',
                marginBottom: 16
              }}
            >
              &larr; Quay lại trang chủ
            </Link>

            <h2 style={{ font: '900 36px/1 var(--display)', textTransform: 'uppercase', marginBottom: 6 }}>
              Đăng Nhập
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>
              Chào mừng bạn trở lại với rạp chiếu phim Cinem
            </p>
          </div>

          <GoogleAuthButton onCredential={handleGoogleCredential} disabled={isLoading} />

          {errorMsg && (
            <div id="loginError" role="alert"
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fca5a5',
                fontSize: 13,
                marginBottom: 16
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleStandardLogin} noValidate>
            {/* Email */}
            <div className="form-group">
              <label htmlFor="loginEmail">Email</label>
              <div className="input-with-icon">
                <input
                  id="loginEmail"
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="username"
                  aria-invalid={invalidEmail || undefined}
                  aria-describedby={invalidEmail ? 'loginError' : undefined}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (invalidEmail) {
                      setInvalidEmail(false)
                      setErrorMsg('')
                    }
                  }}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="loginPassword">
                <span>Mật khẩu</span>
                <Link
                  to="/auth/forgot-password"
                  style={{ color: 'var(--gold)', fontSize: 12, fontWeight: 500 }}
                >
                  Quên mật khẩu?
                </Link>
              </label>
              <div className="input-with-icon">
                <input
                  id="loginPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} />
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                margin: '18px 0 22px'
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: 'var(--muted)'
                }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: 'var(--gold)', width: 16, height: 16 }}
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-gold"
              style={{ width: '100%', height: 48, justifyContent: 'center' }}
              disabled={isLoading}
            >
              {isLoading ? 'Đang xác thực...' : 'Đăng Nhập'}
            </button>
          </form>

          {/* Switch to Register */}
          <div
            style={{
              marginTop: 24,
              paddingTop: 18,
              borderTop: '1px solid var(--line)',
              textAlign: 'center',
              fontSize: 14,
              color: 'var(--muted)'
            }}
          >
            Chưa có tài khoản thành viên?{' '}
            <Link
              to="/auth/register"
              style={{ color: 'var(--gold)', fontWeight: 700 }}
            >
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
