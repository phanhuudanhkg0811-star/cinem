import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { ShowtimeDetails } from '../../components/admin/ShowtimeDetails'
import { todayVN } from '../../utils/schedule'
import { formatTime, posterOf } from '../../utils/movie'
import { useSchedulePosters } from '../../hooks/useSchedulePosters'
import { useCallback, useState } from 'react'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { RoomFormModal, RoomLayoutModal } from '../../components/admin/RoomFormModal'
import { RoomMatrixPreview } from '../../components/admin/RoomMatrixPreview'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { changeRoomStatus, getRooms, getSchedule } from '../../services/catalogService'
import { ROOM_STATUS_LABELS } from '../../utils/room'
import '../../styles/admin.css'

export function AdminRoomsPage() {
  const [toastMessage, showToast] = useToast()
  const [editing, setEditing] = useState(null) // null | 'new' | room
  const [layoutRoom, setLayoutRoom] = useState(null)
  const [previewRoom, setPreviewRoom] = useState(null)
  const [maintenanceRoom, setMaintenanceRoom] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const fetcher = useCallback(() => getRooms(), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const rooms = Array.isArray(data) ? data : []

  const current = rooms.find((r) => r.id === previewRoom) ?? rooms[0]
  const [slot, setSlot] = useState(null)
  const today = todayVN()
  const fetchSchedule = useCallback(() => getSchedule(today), [today])
  const schedule = useQuery(fetchSchedule)
  const shows = (schedule.data ?? [])
    .filter((s) => s.roomId === current?.id && s.status !== 'CANCELLED')
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  const posters = useSchedulePosters(shows.length > 0)
  const setStatus = async (room, status) => {
    setBusy(true)
    setActionError('')
    try {
      await changeRoomStatus(room.id, status)
      showToast(
        status === 'ACTIVE'
          ? `Phòng "${room.name}" đã hoạt động trở lại.`
          : `Phòng "${room.name}" đã chuyển sang bảo trì.`
      )
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
      setMaintenanceRoom(null)
    }
  }

  const saved = (message) => {
    setEditing(null)
    setLayoutRoom(null)
    showToast(message)
    reload()
  }

  return (
    <div>
      <div className="admin-title-row">
        <h1>Phòng chiếu</h1>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
          <Plus size={18} />
          Thêm phòng
        </button>
      </div>
      {actionError && (
        <p className="form-banner" role="alert">
          {actionError}
        </p>
      )}
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <p>Đang tải...</p>
      ) : !current ? (
        <p>Chưa có phòng chiếu.</p>
      ) : (
        <>
          <div className="room-split">
            <div className="studio-panel room-selector">
              <h2>
                Danh sách phòng <small>{rooms.length}</small>
              </h2>
              {rooms.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setPreviewRoom(r.id)}
                  aria-pressed={current.id === r.id}
                >
                  <svg viewBox="0 0 50 40" aria-hidden="true">
                    <path d="M3 6Q25 0 47 6" stroke="currentColor" fill="none" strokeWidth="2" />
                    {Array.from({ length: 40 }, (_, i) => (
                      <rect
                        key={i}
                        x={4 + (i % 8) * 5 + (i % 8 > 1 ? 2 : 0) + (i % 8 > 5 ? 2 : 0)}
                        y={11 + 5.5 * Math.floor(i / 8)}
                        width="3.5"
                        height="3.5"
                        rx=".8"
                        fill="currentColor"
                      />
                    ))}
                  </svg>
                  <span>
                    <b>{r.name}</b>
                    <small>
                      {r.format} · {r.totalSeats} ghế
                    </small>
                  </span>
                  <span aria-label={ROOM_STATUS_LABELS[r.status]} className={'studio-state ' + r.status} />
                </button>
              ))}
              <div className="room-key">
                <span className="studio-state ACTIVE">Hoạt động</span>
                <span className="studio-state MAINTENANCE">Bảo trì</span>
              </div>
            </div>
            <RoomMatrixPreview
              key={current.id}
              room={current}
              busy={busy}
              onEditLayout={setLayoutRoom}
              onEdit={setEditing}
              onStatus={(r) => (r.status === 'ACTIVE' ? setMaintenanceRoom(r) : setStatus(r, 'ACTIVE'))}
            />
          </div>
          <div className="room-today">
            <h2>Suất chiếu hôm nay</h2>
            <Link to="/admin/showtimes">
              Xem lịch <ArrowRight size={16} />
            </Link>
          </div>
          {schedule.error ? (
            <ErrorState message={schedule.error.message} onRetry={schedule.reload} />
          ) : schedule.loading ? (
            <p>Đang tải...</p>
          ) : !shows.length ? (
            <p className="admin-muted">Phòng chưa có suất chiếu.</p>
          ) : (
            <div className="room-strip">
              {shows.map((s) => (
                <button type="button" className="studio-panel" key={s.id} onClick={() => setSlot(s)}>
                  <img alt="" src={posterOf(posters.get(s.movieId))} />
                  <span>
                    <strong>
                      {formatTime(s.startTime)} – {formatTime(s.endTime)}
                    </strong>
                    <small>{s.movieTitle}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {slot && (
        <ShowtimeDetails
          item={slot}
          onClose={() => setSlot(null)}
          onCancelled={() => {
            setSlot(null)
            schedule.reload()
            showToast('Đã hủy suất chiếu.')
          }}
        />
      )}
      {editing && (
        <RoomFormModal
          room={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}

      {layoutRoom && (
        <RoomLayoutModal room={layoutRoom} onClose={() => setLayoutRoom(null)} onSaved={saved} />
      )}

      {maintenanceRoom && (
        <ConfirmDialog
          title="Đặt phòng vào bảo trì"
          message={`Phòng "${maintenanceRoom.name}" sẽ không thể xếp suất chiếu mới. Bạn có chắc chắn không?`}
          confirmLabel="Đặt bảo trì"
          busy={busy}
          onCancel={() => setMaintenanceRoom(null)}
          onConfirm={() => setStatus(maintenanceRoom, 'MAINTENANCE')}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
