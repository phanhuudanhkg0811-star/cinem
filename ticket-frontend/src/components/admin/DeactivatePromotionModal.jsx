import { useEffect, useState } from 'react'
import '../../styles/admin.css'

export function DeactivatePromotionModal({ campaign, busy = false, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Vui lòng nhập lý do tạm ngưng chiến dịch.')
      return
    }
    setError('')
    onConfirm(reason.trim())
  }

  return (
    <div
      className="overlay open admin-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Tạm ngưng chiến dịch khuyến mãi"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="modal confirm-modal">
        <h3>Tạm ngưng chiến dịch?</h3>
        <p className="confirm-msg">
          Mã <strong>{campaign.code}</strong> ({campaign.campaignName}) sẽ bị ngưng hiệu lực ngay lập tức trên cổng đặt vé và bắp nước.
        </p>

        {error && (
          <div className="admin-banner err" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label className="fld">
            <span>Lý do tạm ngưng *</span>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Kết thúc sớm chiến dịch do điều chỉnh ngân sách marketing..."
              maxLength={500}
              disabled={busy}
              required
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-danger btn-sm" disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Xác nhận tạm ngưng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

