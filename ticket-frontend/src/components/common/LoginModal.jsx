import { Icon } from './Icons'

export function LoginModal({ isOpen, onClose, onSuccess }) {
  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    onSuccess()
    onClose()
  }

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal">
        <button className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>Đăng nhập</h3>
        <form className="form" onSubmit={handleSubmit}>
          <label className="sr" htmlFor="liEmail">
            Email
          </label>
          <input
            id="liEmail"
            type="email"
            placeholder="Email"
            autoComplete="username"
            required
          />
          <label className="sr" htmlFor="liPass">
            Mật khẩu
          </label>
          <input
            id="liPass"
            type="password"
            placeholder="Mật khẩu"
            autoComplete="current-password"
            required
          />
          <button className="btn btn-gold" type="submit">
            Đăng nhập
          </button>
          <p className="form-note">
            Chưa có tài khoản?{' '}
            <a
              href="#thanh-vien"
              onClick={onClose}
              style={{ color: 'var(--gold)', fontWeight: 600 }}
            >
              Đăng ký thành viên
            </a>
          </p>
        </form>
      </div>
    </div>
  )
}

