import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { useAuth } from '../../hooks/useAuth'
import { CINEMAS } from '../../services/mockData'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register, loginWithGoogle } = useAuth()

  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    gender: 'MALE',
    preferredCinemaId: CINEMAS[0].id,
    agreeTerms: true
  })

  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Calculate password strength
  const getPasswordStrength = (pass) => {
    if (!pass) return 0
    let score = 0
    if (pass.length >= 8) score++
    if (/[A-Z]/.test(pass)) score++
    if (/[0-9]/.test(pass)) score++
    if (/[^A-Za-z0-9]/.test(pass)) score++
    return score
  }

  const passStrength = getPasswordStrength(formData.password)

  const handleRegister = (e) => {
    e.preventDefault()
    const { fullName, phoneNumber, email, password, confirmPassword, dateOfBirth, agreeTerms } = formData

    if (!fullName.trim() || !phoneNumber.trim() || !email.trim() || !password || !dateOfBirth) {
      setErrorMsg('Vui lòng điền đầy đủ tất cả các trường thông tin.')
      return
    }

    if (!/^0\d{9}$/.test(phoneNumber.trim())) {
      setErrorMsg('Số điện thoại không hợp lệ (cần 10 chữ số bắt đầu bằng 0).')
      return
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrorMsg('Email không đúng định dạng.')
      return
    }

    if (password.length < 8) {
      setErrorMsg('Mật khẩu cần tối thiểu 8 ký tự.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp.')
      return
    }

    if (!agreeTerms) {
      setErrorMsg('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.')
      return
    }

    setIsLoading(true)
    setErrorMsg('')

    setTimeout(() => {
      register(formData)
      setIsLoading(false)
      navigate('/')
    }, 600)
  }

  const handleGoogleRegister = () => {
    setIsLoading(true)
    setTimeout(() => {
      loginWithGoogle()
      setIsLoading(false)
      navigate('/')
    }, 500)
  }

  return (
    <div className="auth-page">
      {/* Visual Showcase (Left) */}
      <div className="auth-visual">
        <div
          className="auth-visual-bg"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1600&auto=format&fit=crop')"
          }}
        />
        <div className="auth-visual-shade" />

        <div className="auth-visual-content">
          <Link to="/" className="logo" style={{ color: '#fff' }}>
            <span className="logo-mark" aria-hidden="true" />
            <span>Cinem</span>
          </Link>

          <div style={{ maxWidth: 460 }}>
            {/* Hologram Card Preview */}
            <div
              className="mcard m-plat"
              style={{
                position: 'relative',
                transform: 'none',
                width: '100%',
                marginBottom: 24,
                boxShadow: '0 20px 40px -10px rgba(229,169,60,0.3)'
              }}
            >
              <div className="row">
                <span className="logo" style={{ fontSize: 20 }}>
                  <span className="logo-mark" style={{ width: 20, height: 20 }} />
                  Cinem
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.1em' }}>
                  HỘI VIÊN MỚI
                </span>
              </div>
              <div style={{ margin: '18px 0 10px' }}>
                <div className="tier" style={{ fontSize: 28 }}>
                  SILVER VIP
                </div>
                <div className="perk" style={{ fontSize: 13 }}>
                  +100 Điểm thưởng kích hoạt tức thì
                </div>
              </div>
              <div className="row">
                <span style={{ fontSize: 12, opacity: 0.8 }}>HẠNG THẺ KHỞI ĐẦU</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--emerald)' }}>100 PTS</span>
              </div>
            </div>

            <h1
              style={{
                font: '900 clamp(30px, 3.5vw, 48px)/1 var(--display)',
                textTransform: 'uppercase',
                marginBottom: 14
              }}
            >
              Gia Nhập Cinem Club
            </h1>

            <p style={{ color: 'rgba(249, 250, 251, 0.8)', fontSize: 14, lineHeight: 1.6 }}>
              Tích điểm đổi vé, mua bắp nước nhận ngay tại quầy không chờ đợi, và nhận quà sinh nhật bất ngờ mỗi năm.
            </p>
          </div>

          <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.15)', paddingTop: 16 }}>
            <p style={{ fontSize: 12, color: 'rgba(249, 250, 251, 0.65)' }}>
              Đăng ký hoàn toàn miễn phí &bull; Bảo mật thông tin chuẩn quốc tế
            </p>
          </div>
        </div>
      </div>

      {/* Form Container (Right) */}
      <div className="auth-form-side">
        <div className="auth-card" style={{ width: 'min(580px, 100%)' }}>
          <div style={{ marginBottom: 20 }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                color: 'var(--muted)',
                marginBottom: 14
              }}
            >
              &larr; Quay lại trang chủ
            </Link>

            <h2 style={{ font: '900 34px/1 var(--display)', textTransform: 'uppercase', marginBottom: 4 }}>
              Đăng Ký Thành Viên
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>
              Nhận ngay <strong style={{ color: 'var(--gold)' }}>100 Điểm Thưởng</strong> vào tài khoản sau khi hoàn tất
            </p>
          </div>

          {/* Google 1-Click Register */}
          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleRegister}
            disabled={isLoading}
          >
            <Icon name="google" />
            <span>Đăng ký nhanh với Google</span>
          </button>

          <div className="auth-divider">
            <span>Hoặc điền thông tin thành viên</span>
          </div>

          {errorMsg && (
            <div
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

          <form onSubmit={handleRegister} noValidate>
            {/* Họ và tên & SĐT */}
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="regName">Họ và tên *</label>
                <div className="input-with-icon">
                  <input
                    id="regName"
                    type="text"
                    placeholder="Nguyễn Văn A"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="regPhone">Số điện thoại (Tra điểm tại quầy) *</label>
                <div className="input-with-icon">
                  <input
                    id="regPhone"
                    type="tel"
                    placeholder="0912345678"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label htmlFor="regEmail">Email (Nhận vé điện tử & QR Code) *</label>
              <div className="input-with-icon">
                <input
                  id="regEmail"
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Mật khẩu & Xác nhận */}
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="regPass">Mật khẩu *</label>
                <div className="input-with-icon">
                  <input
                    id="regPass"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Tối thiểu 8 ký tự"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    className="input-icon-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} />
                  </button>
                </div>
                {/* Strength Meter */}
                {formData.password && (
                  <div className="pass-meter">
                    <div className={`pass-meter-bar ${passStrength >= 1 ? 'active-weak' : ''}`} />
                    <div className={`pass-meter-bar ${passStrength >= 2 ? 'active-medium' : ''}`} />
                    <div className={`pass-meter-bar ${passStrength >= 3 ? 'active-strong' : ''}`} />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="regConfirmPass">Xác nhận mật khẩu *</label>
                <div className="input-with-icon">
                  <input
                    id="regConfirmPass"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Nhập lại mật khẩu"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Ngày sinh & Giới tính */}
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="regDob">
                  <span>Ngày sinh *</span>
                  <small style={{ color: 'var(--gold)', fontSize: 11 }}>Nhận quà sinh nhật 🎂</small>
                </label>
                <div className="input-with-icon">
                  <input
                    id="regDob"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="regGender">Giới tính</label>
                <div className="input-with-icon">
                  <select
                    id="regGender"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Rạp yêu thích */}
            <div className="form-group">
              <label htmlFor="regCinema">Rạp Cinem gần bạn nhất</label>
              <div className="input-with-icon">
                <select
                  id="regCinema"
                  value={formData.preferredCinemaId}
                  onChange={(e) => setFormData({ ...formData, preferredCinemaId: +e.target.value })}
                >
                  {CINEMAS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} &mdash; {c.addr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Checkbox Terms */}
            <div style={{ margin: '16px 0 20px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  fontSize: 12,
                  cursor: 'pointer',
                  color: 'var(--muted)',
                  lineHeight: 1.5
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
                  style={{ accentColor: 'var(--gold)', width: 16, height: 16, marginTop: 2 }}
                />
                <span>
                  Tôi đồng ý với <strong style={{ color: 'var(--text)' }}>Điều khoản dịch vụ</strong> và{' '}
                  <strong style={{ color: 'var(--text)' }}>Chính sách thành viên</strong> của Cinem Entertainment.
                </span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-gold"
              style={{ width: '100%', height: 50, justifyContent: 'center', fontSize: 15 }}
              disabled={isLoading}
            >
              {isLoading ? 'Đang kích hoạt...' : 'Kích Hoạt Tài Khoản & Nhận 100 Điểm'}
            </button>
          </form>

          {/* Switch to Login */}
          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid var(--line)',
              textAlign: 'center',
              fontSize: 14,
              color: 'var(--muted)'
            }}
          >
            Đã có tài khoản thành viên?{' '}
            <Link to="/auth/login" style={{ color: 'var(--gold)', fontWeight: 700 }}>
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
