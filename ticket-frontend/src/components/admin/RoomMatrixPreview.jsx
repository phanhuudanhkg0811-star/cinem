import { useCallback } from 'react'
import { useQuery } from '../../hooks/useQuery'
import { getRoomMatrix } from '../../services/catalogService'
import { countByType, SEAT_TYPES, seatKey, ROOM_TYPE_LABELS } from '../../utils/room'
import { Icon } from '../common/Icons'
import { ErrorState } from '../common/StateViews'
import '../../styles/admin.css'

export function RoomMatrixPreview({ room, onEditLayout, onClose }) {
  const fetcher = useCallback(() => getRoomMatrix(room.id), [room.id])
  const { data, error, loading, reload } = useQuery(fetcher)

  const seats = data?.seats ?? []
  const counts = countByType(seats)
  const active = seats.length - counts.BLOCKED
  const columns = seats.reduce((max, s) => Math.max(max, s.seatColumn), 0)

  // Group seats by row
  const rows = []
  seats.forEach((seat) => {
    let row = rows.find((r) => r.row === seat.seatRow)
    if (!row) {
      row = {
        row: seat.seatRow,
        label: seat.seatRow,
        seats: []
      }
      rows.push(row)
    }
    row.seats.push(seat)
  })

  const rowTotal = data?.rowCount ?? rows.length
  const colTotal = data?.columnCount ?? columns

  return (
    <div className="matrix-preview-card">
      {/* Header Bar */}
      <div className="matrix-preview-header">
        <div className="matrix-preview-title-wrap">
          <div className="matrix-preview-avatar">
            {room.name.slice(0, 1)}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 className="matrix-preview-title">
                Sơ đồ thực tế: {room.name}
              </h3>
              <span className="matrix-preview-badge">
                {ROOM_TYPE_LABELS[room.roomType] ?? room.roomType} • {room.format}
              </span>
            </div>
            <div className="matrix-preview-sub">
              Kích thước: <strong>{rowTotal} hàng × {colTotal} cột</strong> • Ghế hoạt động: <strong style={{ color: 'var(--gold)' }}>{active}</strong> / {seats.length}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => onEditLayout(room)}
            style={{ gap: 6 }}
          >
            <Icon name="edit" style={{ width: 14, height: 14 }} />
            <span>Chỉnh sửa sơ đồ</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Đóng xem sơ đồ"
          >
            <Icon name="x" style={{ width: 14, height: 14 }} />
            <span>Đóng</span>
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--muted)' }}>
          Đang tải sơ đồ ghế phòng {room.name}...
        </div>
      )}

      {error && <ErrorState message={error.message} onRetry={reload} />}

      {!loading && !error && data && (
        <div>
          {/* Legend Counters */}
          <div className="matrix-preview-legend">
            {SEAT_TYPES.map((t) => (
              <div key={t.value} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className={`seat-swatch seat-${t.value}`} style={{ width: 18, height: 18, fontSize: 10, borderRadius: 5 }}>
                  {t.mark}
                </span>
                <span style={{ color: 'var(--text)', fontWeight: 500 }}>{t.label}:</span>
                <strong style={{ color: t.value === 'VIP' ? 'var(--gold)' : t.value === 'SWEETBOX' ? 'var(--crimson)' : 'var(--text)' }}>
                  {counts[t.value] || 0}
                </strong>
              </div>
            ))}
          </div>

          {/* Matrix Visualizer Box */}
          <div className="matrix-preview-canvas">
            <div
              style={{
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                margin: '0 auto',
                minWidth: 'max-content'
              }}
            >
              {/* Screen */}
              <div
                className="seat-screen"
                style={{
                  width: '100%',
                  margin: '0 auto 16px auto',
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '3px'
                }}
              >
                MÀN HÌNH CHIẾU
              </div>

              {/* Rows */}
              {rows.map((r) => (
                <div
                  className="seat-row"
                  key={r.row}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    width: '100%'
                  }}
                >
                  {/* Left row indicator */}
                  <span
                    style={{
                      width: 22,
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: 800,
                      color: 'var(--gold)',
                      userSelect: 'none'
                    }}
                  >
                    {r.label}
                  </span>

                  {/* Seat cells */}
                  <div
                    className="seat-cells"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${columns}, 28px)`,
                      gap: 4
                    }}
                  >
                    {r.seats.map((seat) => {
                      const type = SEAT_TYPES.find((t) => t.value === seat.seatType)
                      return (
                        <div
                          key={seatKey(seat)}
                          className={`seat seat-${seat.seatType}`}
                          style={{
                            gridColumn: seat.seatColumn,
                            width: 28,
                            height: 28,
                            fontSize: 10,
                            cursor: 'default',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                          }}
                          title={`${seat.seatCode} (${type?.label ?? seat.seatType})`}
                        >
                          {type?.mark}
                        </div>
                      )
                    })}
                  </div>

                  {/* Right row indicator */}
                  <span
                    style={{
                      width: 22,
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: 800,
                      color: 'var(--gold)',
                      userSelect: 'none'
                    }}
                  >
                    {r.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
