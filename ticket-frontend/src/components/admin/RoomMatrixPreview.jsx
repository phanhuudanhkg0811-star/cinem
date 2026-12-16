import { useCallback, useState } from 'react'
import { Ellipsis, Pencil, Wrench } from 'lucide-react'
import { useQuery } from '../../hooks/useQuery'
import { getRoomMatrix } from '../../services/catalogService'
import { ROOM_STATUS_LABELS } from '../../utils/room'
import { ErrorState } from '../common/StateViews'
import { SeatMap } from './SeatMap'
export function RoomMatrixPreview({ room, onEditLayout, onEdit, onStatus, busy }) {
  const fetch = useCallback(() => getRoomMatrix(room.id), [room.id])
  const { data, error, loading, reload } = useQuery(fetch)
  const [open, setOpen] = useState(false)
  return (
    <section className="studio-panel room-detail">
      <header>
        <div>
          <h2>{room.name}</h2>
          <span className={'studio-state ' + room.status}>{ROOM_STATUS_LABELS[room.status]}</span>
          <small>
            {room.format} · {room.totalSeats} ghế
          </small>
        </div>
        <button className="btn btn-ghost btn-sm" type="button" onClick={() => onEditLayout(room)}>
          <Pencil size={16} />
          Thiết kế ghế
        </button>
        <div
          className="room-options"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false)
          }}
        >
          <button
            type="button"
            className="studio-icon"
            aria-expanded={open}
            aria-label="Tùy chọn phòng"
            onClick={() => setOpen(!open)}
          >
            <Ellipsis size={19} />
          </button>
          {open && (
            <div className="studio-panel">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onEdit(room)
                }}
              >
                <Pencil size={16} />
                Sửa tên và loại phòng
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setOpen(false)
                  onStatus(room)
                }}
              >
                <Wrench size={16} />
                {room.status === 'ACTIVE' ? 'Đặt bảo trì' : 'Kích hoạt'}
              </button>
            </div>
          )}
        </div>
      </header>
      {loading ? (
        <p className="table-note">Đang tải sơ đồ…</p>
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <SeatMap seats={data?.seats ?? []} />
      )}
    </section>
  )
}
