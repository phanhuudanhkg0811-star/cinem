import { useState } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { SEAT_TYPES, seatKey, countByType } from '../../utils/room'
import '../../styles/rooms.css'

export function Chair({ type }) {
  return (
    <svg viewBox="0 0 32 29" className={'chair chair-' + type} aria-hidden="true">
      {type === 'BLOCKED' ? (
        <path d="M9 7l14 15M9 22L23 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <>
          <rect x="4.5" y="1" width="23" height="19" rx="5" fill="currentColor" />
          <path
            d="M3 12v8q0 5 5 5h16q5 0 5-5v-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {type !== 'STANDARD' && (
            <text x="16" y="15" textAnchor="middle" fill="var(--well)" fontSize="12" fontWeight="700">
              {type === 'VIP' ? 'V' : 'S'}
            </text>
          )}
        </>
      )}
    </svg>
  )
}

export function SeatMap({ seats, editor }) {
  const [zoom, setZoom] = useState(false)
  const [selected, setSelected] = useState(null)
  const rows = new Map()
  let columns = 0
  for (const seat of seats) {
    if (!rows.has(seat.seatRow)) rows.set(seat.seatRow, [])
    rows.get(seat.seatRow).push(seat)
    columns = Math.max(columns, seat.seatColumn)
  }
  const counts = countByType(seats)
  if (!seats.length) return <p className="table-note">Phòng chưa có sơ đồ ghế.</p>
  return (
    <div className="seat-plan">
      <button
        type="button"
        className="map-zoom"
        onClick={() => setZoom(!zoom)}
        aria-label={zoom ? 'Thu nhỏ' : 'Phóng to'}
      >
        {zoom ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>
      <div className="map-scroll">
        <div className={'chair-grid' + (zoom ? ' enlarged' : '')} style={{ '--columns': columns }}>
          <div className="cinema-screen">
            <svg viewBox="0 0 400 32" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 29 Q200 -17 396 29" />
            </svg>
            Màn hình
          </div>
          {Array.from(rows, ([name, row]) => {
            const marker = editor ? (
              <button type="button" onClick={() => editor.row(row)} aria-label={'Đổi cả hàng ' + name}>
                {name}
              </button>
            ) : (
              <span>{name}</span>
            )
            return (
              <div className="chair-row" key={name}>
                {marker}
                {row.map((s) => {
                  const label =
                    s.seatCode + ': ' + (SEAT_TYPES.find((t) => t.value === s.seatType)?.label ?? s.seatType)
                  return (
                    <button
                      type="button"
                      key={seatKey(s)}
                      className="chair-cell"
                      aria-label={label}
                      title={label}
                      style={{ gridColumn: s.seatColumn + 1 }}
                      onClick={(e) => (editor ? editor.click(e, s) : setSelected(label))}
                      onPointerDown={(e) => editor?.down(e, s)}
                      onPointerEnter={(e) => editor?.enter(e, s)}
                    >
                      <Chair type={s.seatType} />
                    </button>
                  )
                })}
                <span style={{ gridColumn: columns + 2 }}>{name}</span>
              </div>
            )
          })}
          <div className="chair-row">
            <span />
            {Array.from({ length: columns }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        </div>
      </div>
      {selected && (
        <p className="seat-info" role="status">
          {selected}
        </p>
      )}
      <div className="chair-key">
        {SEAT_TYPES.filter((t) => counts[t.value] > 0).map((t) => (
          <span key={t.value}>
            <Chair type={t.value} />
            {t.label} <b>{counts[t.value]}</b>
          </span>
        ))}
      </div>
    </div>
  )
}
