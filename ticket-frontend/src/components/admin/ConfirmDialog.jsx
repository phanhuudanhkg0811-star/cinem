import { useEffect } from 'react'
import '../../styles/admin.css'

export function ConfirmDialog({ title, message, confirmLabel = 'Xác nhận', busy = false, tone = 'default', onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div
      className="overlay open admin-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div className="modal confirm-modal">
        <h3>{title}</h3>
        <p className="confirm-msg">{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button type="button" className={`btn btn-sm ${tone === 'danger' ? 'btn-danger' : 'btn-gold'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xử lý...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
