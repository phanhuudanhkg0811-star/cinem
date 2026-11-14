import { useEffect, useState } from 'react'
import { ROLE_LABELS } from '../../utils/adminUser'
import '../../styles/admin.css'

export function UserRoleModal({ user, busy = false, onClose, onSubmit }) {
  const [role, setRole] = useState(user.role)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="overlay open admin-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Đổi vai trò"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal confirm-modal">
        <h3>Đổi vai trò</h3>
        <p className="confirm-msg">{user.fullName || user.email}</p>
        <label className="fld">
          <span>Vai trò</span>
          <select value={role} onChange={(e) => setRole(e.target.value)} disabled={busy}>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => onSubmit(role)}
            disabled={busy || role === user.role}
          >
            {busy ? 'Đang xử lý...' : 'Lưu'}
          </button>
        </div>
      </div>
    </div>
  )
}
