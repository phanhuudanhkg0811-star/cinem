import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      setIsSubmitted(true)
    }, 600)
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div
          className="auth-visual-bg"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1600&auto=format&fit=crop')"
          }}
        />
        <div className="auth-visual-shade" />

        <div className="auth-visual-content">
          <Link to="/" className="logo" style={{ color: '#fff' }}>
            <span className="logo-mark" aria-hidden="true" />
            <span>Cinem</span>
          </Link>

          <div style={{ maxWidth: 440 }}>
            <h1
              style={{
                font: '900 clamp(32px, 3.5vw, 48px)/1 var(--display)',
                textTransform: 'uppercase',
                marginBottom: 14
              }}
            >
              Bảo Mật Tài Khoản
            </h1>
            <p style={{ color: 'rgba(249, 250, 251, 0.8)', fontSize: 14, lineHeight: 1.6 }}>
              Hệ thống bảo vệ tài khoản thành viên Cinem với mã xác thực 6 chữ số gửi trực tiếp về email đăng ký.
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.15)', paddingTop: 16 }}>
            <p style={{ fontSize: 12, color: 'rgba(249, 250, 251, 0.65)' }}>
              Hotline hỗ trợ 24/7: 1900-CINEM
            </p>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card auth-form-card-enter">
          <div style={{ marginBottom: 24 }}>
            <Link
              to="/auth/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: 'var(--muted)',
                marginBottom: 16
              }}
            >
              &larr; Quay lại đăng nhập
            </Link>

            <h2 style={{ font: '900 34px/1 var(--display)', textTransform: 'uppercase', marginBottom: 6 }}>
              Quên Mật Khẩu
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>
              Nhập email đăng ký của bạn để nhận liên kết đặt lại mật khẩu
            </p>
          </div>

          {isSubmitted ? (
            <div
              style={{
                padding: '20px',
                borderRadius: 16,
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                textAlign: 'center'
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: 'var(--emerald)',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 12px'
                }}
              >
                <Icon name="check" />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: '#fff' }}>
                Đã Gửi Hướng Dẫn
              </h3>
              <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 18 }}>
                Vui lòng kiểm tra hộp thư đến của email <strong style={{ color: '#fff' }}>{email}</strong> và làm theo hướng dẫn để tạo mật khẩu mới.
              </p>
              <Link to="/auth/login" className="btn btn-gold btn-sm" style={{ display: 'inline-flex' }}>
                Về trang đăng nhập
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="fpEmail">Địa chỉ Email đã đăng ký</label>
                <div className="input-with-icon">
                  <input
                    id="fpEmail"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-gold"
                style={{ width: '100%', height: 48, justifyContent: 'center', marginTop: 12 }}
                disabled={isLoading}
              >
                {isLoading ? 'Đang gửi...' : 'Gửi Mã Xác Thực'}
              </button>
            </form>
          )}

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
            Nhớ mật khẩu rồi?{' '}
            <Link to="/auth/login" style={{ color: 'var(--gold)', fontWeight: 700 }}>
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

