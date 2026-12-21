import { useState, useRef, useEffect } from 'react'
import { Undo2 } from 'lucide-react'
import { SEAT_TYPES, getNextSeatType } from '../../utils/room'
import { SeatMap, Chair } from './SeatMap'

export function SeatLayoutEditor({ seats, onPaint }) {
  const [brush, setBrush] = useState('VIP')
  const [undo, setUndo] = useState([])
  const stroke = useRef(null)

  useEffect(() => {
    // A drag can finish outside the map.
    const stop = () => {
      stroke.current = null
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('blur', stop)
    }
  }, [])
  const apply = (group, type) => {
    const changed = group.filter((s) => s.seatType !== type)
    if (!changed.length) return
    setUndo((prev) => [...prev.slice(-49), changed])
    changed.forEach((s) => onPaint(s, type))
  }
  const revert = () => {
    undo.at(-1)?.forEach((s) => onPaint(s, s.seatType))
    setUndo((prev) => prev.slice(0, -1))
  }
  const editor = {
    row: (row) => apply(row, brush || getNextSeatType(row[0].seatType)),
    down: (e, s) => {
      stroke.current = null
      if (brush && e.pointerType === 'mouse' && e.button === 0) {
        stroke.current = e.pointerId
        apply([s], brush)
      }
    },
    enter: (e, s) => {
      if (brush && stroke.current === e.pointerId && e.buttons & 1) apply([s], brush)
    },
    click: (e, s) => {
      // Touch scrolling cancels click. A mouse stroke already painted on pointerdown.
      if (!brush || e.detail === 0 || e.nativeEvent.pointerType !== 'mouse')
        apply([s], brush || getNextSeatType(s.seatType))
      stroke.current = null
    }
  }
  return (
    <div className="layout-edit">
      <div className="brushes">
        {SEAT_TYPES.map((t) => (
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            key={t.value}
            onClick={() => setBrush(t.value)}
            aria-pressed={brush === t.value}
          >
            <Chair type={t.value} />
            {t.label}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-pressed={!brush}
          onClick={() => setBrush(null)}
        >
          Đổi lần lượt
        </button>
        <button
          type="button"
          className="studio-icon"
          aria-label="Hoàn tác"
          title="Hoàn tác"
          onClick={revert}
          disabled={!undo.length}
        >
          <Undo2 size={17} />
        </button>
      </div>
      <details>
        <summary>Mẫu bố trí ghế</summary>
        <div className="brushes">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              apply(
                seats.filter((s) => s.seatRow === seats.at(-1).seatRow),
                'SWEETBOX'
              )
            }
          >
            Hàng cuối Sweetbox
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const rows = [...new Set(seats.map((s) => s.seatRow))]
              apply(
                seats.filter((s) => Math.abs(rows.indexOf(s.seatRow) - (rows.length - 1) / 2) <= 1),
                'VIP'
              )
            }}
          >
            Hàng giữa VIP
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => apply(seats, 'STANDARD')}>
            Tất cả ghế thường
          </button>
        </div>
      </details>
      <p>Chạm vào ghế hoặc chọn chữ cái để đổi cả hàng.{brush && ' Kéo chuột để tô nhiều ghế.'}</p>
      <SeatMap seats={seats} editor={editor} />
    </div>
  )
}
