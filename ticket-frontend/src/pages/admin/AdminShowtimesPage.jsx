import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { ShowtimeFormModal } from '../../components/admin/ShowtimeFormModal'
import { ShowtimeOptimizationPanel } from '../../components/admin/ShowtimeOptimizationPanel'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { cancelShowtime, getRooms, getSchedule } from '../../services/catalogService'
import { formatPrice, formatReleaseDate, formatTime } from '../../utils/movie'
import {
  hourLabel,
  minutesFromTimelineStart,
  shiftDate,
  SHOWTIME_STATUS_LABELS,
  TIMELINE_END_HOUR,
  TIMELINE_MINUTES,
  TIMELINE_START_HOUR,
  todayVN
} from '../../utils/schedule'
import { ROOM_STATUS_LABELS } from '../../utils/room'
import '../../styles/admin.css'
import '../../styles/admin-catalog-mobile.css'

const HOURS = Array.from({ length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 }, (_, i) => TIMELINE_START_HOUR + i)

function ShowtimeBlock({ item, date, onSelect }) {
  const start = minutesFromTimelineStart(item.startTime, date)
  const end = minutesFromTimelineStart(item.endTime, date)
  const blocked = minutesFromTimelineStart(item.blockedUntil, date)
  const mainWidth = Math.max(end - start, 6)
  const bufferWidth = Math.max(blocked - end, 0)
  const cancelled = item.status === 'CANCELLED'
  const status = SHOWTIME_STATUS_LABELS[item.status] ?? item.status
  const label = `${item.movieTitle}, ${formatTime(item.startTime)} - ${formatTime(item.endTime)}${cancelled ? ', đã hủy' : ''}`

  return (
    <button
      type="button"
      className={`tl-block ${cancelled ? 'cancelled' : ''}`}
      style={{ '--showtime-left': start + 'px', '--showtime-width': (mainWidth + bufferWidth) + 'px' }}
      onClick={() => onSelect(item)}
      aria-label={label}
      title={label}
    >
      <span className="tl-main" style={{ width: mainWidth }}>
        <strong>{item.movieTitle}</strong>
        <small>
          {formatTime(item.startTime)} - {formatTime(item.endTime)}
          {start >= (24 - TIMELINE_START_HOUR) * 60 && (
            <span className="showtime-agenda-next-day"> hôm sau</span>
          )}
        </small>
      </span>
      <span className="showtime-agenda-status">{status}</span>
      {bufferWidth > 0 && <span className="tl-buffer" style={{ width: bufferWidth }} aria-hidden="true" />}
    </button>
  )
}

function ShowtimeDetails({ item, onClose, onCancelled }) {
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
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label="Chi tiết suất chiếu">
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

export function AdminShowtimesPage() {
  const [toastMessage, showToast] = useToast()
  const [date, setDate] = useState(todayVN)
  const [activeTab, setActiveTab] = useState('schedule')
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState(null)

  const scheduleFetcher = useCallback(() => getSchedule(date), [date])
  const schedule = useQuery(scheduleFetcher)
  const roomsFetcher = useCallback(() => getRooms(), [])
  const roomsQuery = useQuery(roomsFetcher)

  const error = schedule.error || roomsQuery.error
  const loading = schedule.loading || roomsQuery.loading
  const rooms = Array.isArray(roomsQuery.data) ? roomsQuery.data : []
  const items = Array.isArray(schedule.data) ? schedule.data : []

  const reload = () => {
    schedule.reload()
    roomsQuery.reload()
  }

  const changeDate = (value) => {
    if (value) setDate(value)
  }

  const handleOptimizationApplied = (appliedItems) => {
    const targetDate = Array.isArray(appliedItems)
      ? appliedItems
        .map((item) => item?.date)
        .filter(Boolean)
        .sort()[0]
      : null

    if (targetDate && targetDate !== date) setDate(targetDate)
    else schedule.reload()
  }

  const tabs = (
    <div className="admin-tabs" role="tablist" aria-label="Quản lý lịch chiếu">
      {[['schedule', 'calendar', 'Lịch chiếu'], ['optimization', 'sparkles', 'Gợi ý AI']].map(([key, icon, label]) => (
        <button key={key} type="button" role="tab" aria-selected={activeTab === key}
          className={`admin-tab-btn ${activeTab === key ? 'active' : ''}`} onClick={() => setActiveTab(key)}>
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="admin-catalog-view">
      <div className="admin-title-row">
        <div>
          <h1>Lịch chiếu</h1>
          <p className="admin-muted">Xếp suất chiếu theo phòng. Mỗi suất giữ phòng thêm 15 phút để dọn dẹp.</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setAdding(true)} disabled={rooms.length === 0}>
          Thêm suất chiếu
        </button>
      </div>
      {tabs}

      <div hidden={activeTab !== 'optimization'}>
        <ShowtimeOptimizationPanel onApplied={handleOptimizationApplied} />
      </div>

      <div hidden={activeTab === 'optimization'}>
        <div className="admin-toolbar showtime-date-toolbar">
        <button type="button" className="icon-btn" onClick={() => changeDate(shiftDate(date, -1))} aria-label="Ngày trước">
          <Icon name="chevron-left" />
        </button>
        <input
          type="date"
          className="date-input"
          value={date}
          onChange={(e) => changeDate(e.target.value)}
          aria-label="Chọn ngày"
        />
        <button type="button" className="icon-btn" onClick={() => changeDate(shiftDate(date, 1))} aria-label="Ngày sau">
          <Icon name="chevron-right" />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate(todayVN())}>
          Hôm nay
        </button>
        <span className="admin-muted tl-date">{formatReleaseDate(date)}</span>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="timeline-wrap" aria-busy={loading}>
          <div className="tl">
            <div className="tl-row tl-head">
              <div className="tl-label">Phòng</div>
              <div className="tl-track" style={{ width: TIMELINE_MINUTES }}>
                {HOURS.map((h) => (
                  <span key={h} className="tl-hour" style={{ left: (h - TIMELINE_START_HOUR) * 60 }}>
                    {hourLabel(h)}
                  </span>
                ))}
              </div>
            </div>
            {loading && <p className="table-note">Đang tải...</p>}
            {!loading && rooms.length === 0 && <p className="table-note">Chưa có phòng chiếu nào.</p>}
            {!loading &&
              rooms.map((room) => (
                <div className="tl-row" key={room.id}>
                  <div className="tl-label">
                    <strong>{room.name}</strong>
                    <small>
                      {room.format}
                      {room.status !== 'ACTIVE' ? ` - ${ROOM_STATUS_LABELS[room.status] ?? room.status}` : ''}
                    </small>
                  </div>
                  <div className={`tl-track ${room.status !== 'ACTIVE' ? 'inactive' : ''}`} style={{ width: TIMELINE_MINUTES }}>
                    {items
                      .filter((item) => item.roomId === room.id)
                      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
                      .map((item) => (
                        <ShowtimeBlock key={item.id} item={item} date={date} onSelect={setSelected} />
                      ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {!error && !loading && rooms.length > 0 && items.length === 0 && (
        <p className="admin-muted tl-empty">Chưa có suất chiếu nào trong ngày này.</p>
      )}

      {adding && (
        <ShowtimeFormModal
          date={date}
          rooms={rooms}
          onClose={() => setAdding(false)}
          onSaved={(savedDate) => {
            setAdding(false)
            showToast('Đã thêm suất chiếu.')
            if (savedDate !== date) setDate(savedDate)
            else schedule.reload()
          }}
        />
      )}

      {selected && (
        <ShowtimeDetails
          item={selected}
          onClose={() => setSelected(null)}
          onCancelled={(item) => {
            setSelected(null)
            showToast(`Đã hủy suất chiếu "${item.movieTitle}".`)
            schedule.reload()
          }}
        />
      )}

      </div>

      <Toast message={toastMessage} />
    </div>
  )
}
