import { useState, useEffect } from 'react'
import { Icon } from '../common/Icons'
import { ConfirmDialog } from './ConfirmDialog'
import { cancelShowtime } from '../../services/catalogService'
import { formatPrice, formatTime } from '../../utils/movie'
import { SHOWTIME_STATUS_LABELS } from '../../utils/schedule'
export function ShowtimeDetails({ item, onClose, onCancelled }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const cancellable = item.status === 'SCHEDULED' || item.status === 'OPEN_BOOKING'

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !confirming) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, confirming])

  const confirmCancel = async () => {
    setBusy(true)
    setError('')
    try {
      await cancelShowtime(item.id)
      onCancelled(item)
    } catch (err) {
      setConfirming(false)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const rows = [
    ['Phim', item.movieTitle],
    ['Phòng', `${item.roomName} (${item.format})`],
    ['Bắt đầu', formatTime(item.startTime)],
    ['Kết thúc', formatTime(item.endTime)],
    ['Phòng được giữ đến', formatTime(item.blockedUntil)],
    ['Giá vé cơ bản', formatPrice(item.basePrice)],
    ['Trạng thái', SHOWTIME_STATUS_LABELS[item.status] ?? item.status]
  ]

  return (
    <div
      className="overlay open admin-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết suất chiếu"
    >
      <div className="modal showtime-modal">
        <button type="button" className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>Chi tiết suất chiếu</h3>
        {error && (
          <p className="form-banner" role="alert">
            {error}
          </p>
        )}
        <dl className="detail-list">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Đóng
          </button>
          {cancellable && (
            <button type="button" className="btn btn-gold btn-sm" onClick={() => setConfirming(true)}>
              Hủy suất chiếu
            </button>
          )}
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Hủy suất chiếu"
          message={`Suất chiếu "${item.movieTitle}" lúc ${formatTime(item.startTime)} tại ${item.roomName} sẽ bị hủy và giải phóng phòng. Bạn có chắc chắn không?`}
          confirmLabel="Hủy suất chiếu"
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={confirmCancel}
        />
      )}
    </div>
  )
}
