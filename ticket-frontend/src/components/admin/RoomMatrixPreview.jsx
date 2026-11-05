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

  return (
    <div
      style={{
        padding: '16px 20px',
        background: 'rgba(18, 20, 26, 0.95)',
        border: '1px solid rgba(229, 169, 60, 0.3)',
        borderRadius: 14,
        margin: '10px 0',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)'
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          paddingBottom: 14,
          borderBottom: '1px solid var(--line)',
          marginBottom: 14
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'rgba(229, 169, 60, 0.15)',
              color: 'var(--gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 16
            }}
          >
            {room.name.slice(0, 1)}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
                Sơ đồ thực tế: {room.name}
              </h3>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 6,
                  background: 'rgba(229, 169, 60, 0.2)',
                  color: 'var(--gold)'
                }}
              >
                {ROOM_TYPE_LABELS[room.roomType] ?? room.roomType} • {room.format}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
              Kích thước: {data ? `${data.rows} hàng × ${data.columns} cột` : '...'} • Ghế hoạt động: {active}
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
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 14,
              alignItems: 'center',
              fontSize: 12,
              marginBottom: 14,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--line)'
            }}
          >
            {SEAT_TYPES.map((t) => (
              <div key={t.value} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className={`seat-swatch seat-${t.value}`} style={{ width: 16, height: 16, fontSize: 10 }}>
                  {t.mark}
                </span>
                <span>{t.label}:</span>
                <strong style={{ color: t.value === 'VIP' ? 'var(--gold)' : t.value === 'SWEETBOX' ? '#f43f5e' : 'var(--text)' }}>
                  {counts[t.value] || 0}
                </strong>
              </div>
            ))}
          </div>

          {/* Matrix Visualizer Box */}
          <div
            style={{
              overflowX: 'auto',
              maxHeight: '45vh',
              padding: '16px',
              borderRadius: 12,
              background: 'var(--bg, #0d0f14)',
              border: '1px solid var(--line)'
            }}
          >
            <div style={{ display: 'grid', gap: 4, width: 'max-content', minWidth: '100%' }}>
              {/* Screen */}
              <div
                className="seat-screen"
                style={{
                  margin: '0 0 16px 28px',
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '3px',
                  boxShadow: '0 4px 16px rgba(229, 169, 60, 0.15)'
                }}
              >
                MÀN HÌNH CHIẾU
              </div>

              {/* Rows */}
              {rows.map((r) => (
                <div className="seat-row" key={r.row} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 22,
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--gold)'
                    }}
                  >
                    {r.label}
                  </span>
                  <div className="seat-cells" style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 28px)`, gap: 4 }}>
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
                            cursor: 'default'
                          }}
                          title={`${seat.seatCode} (${type?.label ?? seat.seatType})`}
                        >
                          {type?.mark}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
