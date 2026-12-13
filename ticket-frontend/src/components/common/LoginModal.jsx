import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icons'
import { useAuth } from '../../hooks/useAuth'
import { authErrorMessage, isAuthEmail } from '../../utils/authForm'

export function LoginModal({ isOpen, onClose, onSuccess }) {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }

    if (!isAuthEmail(email)) {
      setErrorMsg('Email không đúng định dạng.')
      return
    }

    setIsLoading(true)
    setErrorMsg('')

    try {
      await login(email.trim(), password)
      if (onSuccess) onSuccess()
      onClose()
    } catch (err) {
      setErrorMsg(authErrorMessage(err, 'Email hoặc mật khẩu không chính xác.'))
    } finally {
      setIsLoading(false)
    }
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

        {errorMsg && (
          <div role="alert"
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#fca5a5',
              fontSize: 13,
              marginBottom: 14
            }}
          >
            {errorMsg}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="sr" htmlFor="liEmail">
            Email
          </label>
          <input
            id="liEmail"
            type="email"
            placeholder="Email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button className="btn btn-gold" type="submit" disabled={isLoading}>
            {isLoading ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>
          <p className="form-note">
            Chưa có tài khoản?{' '}
            <Link
              to="/auth/register"
              onClick={onClose}
              style={{ color: 'var(--gold)', fontWeight: 600 }}
            >
              Đăng ký thành viên
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
