import { useState } from 'react'
import { Icon } from './Icons'
import { useAuth } from '../../hooks/useAuth'

function ProfileModalContent({ onClose, onSuccess }) {
  const { user, updateProfile } = useAuth()

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    avatarUrl: user?.avatarUrl || '',
    dateOfBirth: user?.dateOfBirth || '',
    gender: user?.gender || 'MALE'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!user) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên.')
      return
    }

    setIsLoading(true)
    setErrorMsg('')
    setSuccessMsg('')

    try {
      await updateProfile({
        fullName: formData.fullName.trim(),
        phoneNumber: formData.phoneNumber ? formData.phoneNumber.trim() : null,
        avatarUrl: formData.avatarUrl ? formData.avatarUrl.trim() : null,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender
      })
      setSuccessMsg('Cập nhật hồ sơ thành công!')
      if (onSuccess) onSuccess()
      setTimeout(() => {
        onClose()
      }, 1200)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cập nhật thất bại. Vui lòng thử lại.'
      setErrorMsg(msg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Chỉnh sửa hồ sơ"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal" style={{ maxWidth: 480, width: '92%' }}>
        <button className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" />
        </button>

        <h3 style={{ marginBottom: 4 }}>Hồ sơ thành viên</h3>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>
          Quản lý thông tin cá nhân và tích lũy điểm thưởng Cinem
        </p>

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

        {successMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#6ee7b7',
              fontSize: 13,
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Icon name="check" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Avatar Preview & URL */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <img
              src={
                formData.avatarUrl ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&q=80'
              }
              alt="Avatar"
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--gold)'
              }}
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&q=80'
              }}
            />
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>
                Link ảnh đại diện (URL)
              </label>
              <input
                type="url"
                placeholder="https://example.com/avatar.jpg"
                value={formData.avatarUrl}
                onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                style={{
                  width: '100%',
                  height: 38,
                  borderRadius: 10,
                  border: '1px solid var(--line)',
                  background: 'var(--bg)',
                  padding: '0 12px',
                  color: 'var(--text)',
                  fontSize: 13
                }}
              />
            </div>
          </div>

          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="profileName">Họ và tên *</label>
            <div className="input-with-icon">
              <input
                id="profileName"
                type="text"
                placeholder="Họ và tên"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                required
              />
            </div>
          </div>

          {/* Email (Readonly) */}
          <div className="form-group">
            <label>
              <span>Email tài khoản</span>
              <small style={{ color: 'var(--muted)', fontSize: 11 }}>Cố định</small>
            </label>
            <div className="input-with-icon">
              <input
                type="email"
                value={user.email}
                disabled
                style={{ opacity: 0.7, cursor: 'not-allowed', background: 'rgba(255, 255, 255, 0.03)' }}
              />
            </div>
          </div>

          {/* Phone Number */}
          <div className="form-group">
            <label htmlFor="profilePhone">Số điện thoại</label>
            <div className="input-with-icon">
              <input
                id="profilePhone"
                type="tel"
                placeholder="0912345678"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              />
            </div>
          </div>

          {/* Date of Birth & Gender in grid */}
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="profileDob">Ngày sinh</label>
              <div className="input-with-icon">
                <input
                  id="profileDob"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="profileGender">Giới tính</label>
              <div className="input-with-icon">
                <select
                  id="profileGender"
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

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-gold"
              disabled={isLoading}
              style={{ flex: 1.5, justifyContent: 'center' }}
            >
              {isLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ProfileModal({ isOpen, onClose, onSuccess }) {
  if (!isOpen) return null
  return <ProfileModalContent onClose={onClose} onSuccess={onSuccess} />
}
