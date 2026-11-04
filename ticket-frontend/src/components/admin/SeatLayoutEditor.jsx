import { useState } from 'react'
import { countByType, SEAT_TYPES, seatKey } from '../../utils/room'
import '../../styles/admin.css'

/**
 * Controlled seat painter. `seats` is the full list ({ seatRow, seatColumn, seatCode, seatType });
 * `onPaint(seat, seatType)` is called when a seat is clicked with the selected brush.
 */
export function SeatLayoutEditor({ seats, onPaint }) {
  const [brush, setBrush] = useState('VIP')
  const counts = countByType(seats)
  const active = seats.length - counts.BLOCKED

  const columns = seats.reduce((max, s) => Math.max(max, s.seatColumn), 0)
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
    <div className="seat-editor">
      <div className="seat-legend" role="group" aria-label="Loại ghế để tô">
        {SEAT_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            className={`seat-legend-btn ${brush === t.value ? 'active' : ''}`}
            aria-pressed={brush === t.value}
            onClick={() => setBrush(t.value)}
          >
            <span className={`seat-swatch seat-${t.value}`} aria-hidden="true">
              {t.mark}
            </span>
            {t.label}
            <strong>{counts[t.value]}</strong>
          </button>
        ))}
        <span className="admin-muted seat-total">Ghế hoạt động: {active}</span>
      </div>

      <div className="seat-scroll">
        <div className="seat-grid">
          <div className="seat-screen" aria-hidden="true">
            Màn hình
          </div>
          {rows.map((r) => (
            <div className="seat-row" key={r.row}>
              <span className="seat-row-label" aria-hidden="true">
                {r.label}
              </span>
              <div className="seat-cells" style={{ gridTemplateColumns: `repeat(${columns}, 32px)` }}>
                {r.seats.map((seat) => {
                  const type = SEAT_TYPES.find((t) => t.value === seat.seatType)
                  return (
                    <button
                      key={seatKey(seat)}
                      type="button"
                      className={`seat seat-${seat.seatType}`}
                      style={{ gridColumn: seat.seatColumn }}
                      onClick={() => onPaint(seat, brush)}
                      aria-label={`${seat.seatCode}: ${type?.label ?? seat.seatType}`}
                      title={`${seat.seatCode} - ${type?.label ?? seat.seatType}`}
                    >
                      {type?.mark}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
