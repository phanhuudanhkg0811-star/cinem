import { Link } from 'react-router-dom'

export function ForgotPasswordPage() {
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
            <p style={{ font: '900 clamp(32px, 3.5vw, 48px)/1 var(--display)', marginBottom: 14 }}>
              Tài khoản Cinem
            </p>
            <p style={{ color: 'rgba(249, 250, 251, 0.8)', fontSize: 14, lineHeight: 1.6 }}>
              Trợ giúp khi bạn không thể truy cập tài khoản.
            </p>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card auth-form-card-enter">
          <h1 style={{ font: '900 34px/1 var(--display)', textTransform: 'uppercase', marginBottom: 12 }}>
            Quên mật khẩu
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 10 }}>
            Cinem hiện chưa hỗ trợ đặt lại mật khẩu qua email. Không có email nào được gửi.
          </p>
          <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 22 }}>
            Nếu bạn đã dùng Google để tạo tài khoản, hãy đăng nhập bằng Google khi tùy chọn này khả dụng.
            Nếu vẫn không thể truy cập, hãy liên hệ bộ phận hỗ trợ của rạp.
          </p>
          <Link to="/auth/login" className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }}>
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  )
}
