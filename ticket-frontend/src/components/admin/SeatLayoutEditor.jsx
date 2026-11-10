import { useState, useEffect, useCallback } from 'react'
import { countByType, SEAT_TYPES, seatKey, getNextSeatType } from '../../utils/room'
import { Icon } from '../common/Icons'
import '../../styles/admin.css'

/**
 * Visual Interactive Seat Matrix Editor.
 * Supports:
 * 1. Cycle Mode: Click any seat to cycle through Standard -> VIP -> Sweetbox -> Blocked -> Standard.
 * 2. Brush Mode: Select a seat type and click/drag across seats to paint them.
 * 3. Quick Row Painter: Click any row letter (A, B, C...) to paint the entire row.
 * 4. Presets: Middle VIP rows, Back Sweetbox row, Reset to Standard.
 */
export function SeatLayoutEditor({ seats, onPaint, onPaintBatch }) {
  // 'cycle' (click to toggle types) | 'brush' (paint with selected type)
  const [mode, setMode] = useState('cycle')
  const [brush, setBrush] = useState('VIP')
  const [isMouseDown, setIsMouseDown] = useState(false)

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

  // Global mouse up handler for drag-to-paint
  useEffect(() => {
    const handleMouseUp = () => setIsMouseDown(false)
    window.addEventListener('mouseup', handleMouseUp)
    return () => window.removeEventListener('mouseup', handleMouseUp)
  }, [])

  // Helper to paint multiple seats
  const paintSeats = useCallback(
    (seatsToChange, targetType) => {
      if (onPaintBatch) {
        onPaintBatch(seatsToChange, targetType)
      } else {
        seatsToChange.forEach((s) => onPaint(s, targetType))
      }
    },
    [onPaint, onPaintBatch]
  )

  // Handle single seat click
  const handleSeatClick = (seat) => {
    if (mode === 'cycle') {
      const nextType = getNextSeatType(seat.seatType)
      onPaint(seat, nextType)
    } else {
      onPaint(seat, brush)
    }
  }

  // Handle mouse drag over seat
  const handleSeatMouseEnter = (seat) => {
    if (isMouseDown && mode === 'brush') {
      onPaint(seat, brush)
    }
  }

  // Quick action: Paint entire row
  const handlePaintRow = (rowObj) => {
    if (mode === 'brush') {
      paintSeats(rowObj.seats, brush)
    } else {
      // In cycle mode, find the dominant type or cycle the first seat's next type
      const firstType = rowObj.seats[0]?.seatType || 'STANDARD'
      const nextType = getNextSeatType(firstType)
      paintSeats(rowObj.seats, nextType)
    }
  }

  // Quick Preset: Set middle rows to VIP
  const applyVipPreset = () => {
    if (rows.length === 0) return
    const totalRows = rows.length
    // Pick middle ~40% of rows
    const startIdx = Math.max(1, Math.floor(totalRows * 0.3))
    const endIdx = Math.min(totalRows - 1, Math.ceil(totalRows * 0.75))
    const vipSeats = []
    for (let i = startIdx; i < endIdx; i++) {
      rows[i].seats.forEach((s) => {
        if (s.seatType !== 'BLOCKED') vipSeats.push(s)
      })
    }
    paintSeats(vipSeats, 'VIP')
  }

  // Quick Preset: Set last row to SWEETBOX
  const applySweetboxPreset = () => {
    if (rows.length === 0) return
    const lastRow = rows[rows.length - 1]
    paintSeats(lastRow.seats, 'SWEETBOX')
  }

  // Quick Preset: Reset all to STANDARD
  const applyResetPreset = () => {
    paintSeats(seats, 'STANDARD')
  }

  return (
    <div className="seat-editor" onDragStart={(e) => e.preventDefault()}>
      {/* Mode Switcher & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 14px',
          borderRadius: 12,
          background: 'var(--surface)',
          border: '1px solid var(--line)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Chế độ thiết kế:</span>
          <div
            style={{
              display: 'inline-flex',
              padding: 3,
              borderRadius: 8,
              background: 'var(--elev)',
              border: '1px solid var(--line)'
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${mode === 'cycle' ? 'btn-gold' : 'btn-ghost'}`}
              onClick={() => setMode('cycle')}
              style={{
                fontSize: 12,
                padding: '4px 10px',
                borderRadius: 6,
                fontWeight: 600,
                border: 'none'
              }}
            >
              🔄 Click Xoay Vòng (Standard ➔ VIP ➔ Sweetbox ➔ Lối đi)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'brush' ? 'btn-gold' : 'btn-ghost'}`}
              onClick={() => setMode('brush')}
              style={{
                fontSize: 12,
                padding: '4px 10px',
                borderRadius: 6,
                fontWeight: 600,
                border: 'none'
              }}
            >
              🖌️ Cọ Tô (Kéo Chuột)
            </button>
          </div>
        </div>

        {/* Quick Presets Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--muted)', marginRight: 2 }}>Mẫu nhanh:</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={applyVipPreset}
            title="Đổi các hàng giữa thành ghế VIP"
            style={{ fontSize: 11, padding: '3px 8px' }}
          >
            ⭐ Hàng giữa VIP
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={applySweetboxPreset}
            title="Đổi hàng cuối cùng thành ghế đôi Sweetbox"
            style={{ fontSize: 11, padding: '3px 8px' }}
          >
            💕 Hàng cuối Sweetbox
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={applyResetPreset}
            title="Đặt lại toàn bộ sơ đồ thành ghế Thường"
            style={{ fontSize: 11, padding: '3px 8px' }}
          >
            ⬜ Đặt lại chuẩn
          </button>
        </div>
      </div>

      {/* Legend & Brush Selection */}
      <div className="seat-legend" role="group" aria-label="Loại ghế">
        {SEAT_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            className={`seat-legend-btn ${mode === 'brush' && brush === t.value ? 'active' : ''}`}
            aria-pressed={mode === 'brush' && brush === t.value}
            onClick={() => {
              setBrush(t.value)
              setMode('brush')
            }}
            title={
              mode === 'brush'
                ? `Đang chọn cọ: ${t.label}`
                : `Bấm để chọn cọ ${t.label}`
            }
          >
            <span className={`seat-swatch seat-${t.value}`} aria-hidden="true">
              {t.mark}
            </span>
            <span>{t.label}</span>
            <strong style={{ marginLeft: 4 }}>{counts[t.value] || 0}</strong>
          </button>
        ))}
        <span className="admin-muted seat-total" style={{ fontWeight: 600 }}>
          Ghế hoạt động: <strong style={{ color: 'var(--gold)' }}>{active}</strong> / {seats.length}
        </span>
      </div>

      {/* Interactive Helper Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          color: 'var(--text)',
          padding: '8px 12px',
          borderRadius: 8,
          background: 'color-mix(in srgb, var(--gold) 12%, var(--surface))',
          border: '1px dashed color-mix(in srgb, var(--gold) 40%, transparent)'
        }}
      >
        <Icon name="sparkles" style={{ width: 14, height: 14, color: 'var(--gold)', flexShrink: 0 }} />
        <span>
          {mode === 'cycle'
            ? '💡 Chế độ Xoay Vòng: Click vào từng ô ghế để đổi: Thường (xám) ➔ VIP (vàng) ➔ Sweetbox (đỏ) ➔ Lối đi (khóa). Click vào chữ cái đầu hàng (ví dụ [A]) để đổi cả hàng.'
            : `💡 Chế độ Cọ Vẽ: Nhấp hoặc giữ chuột kéo qua các ghế để tô hàng loạt thành "${SEAT_TYPES.find((t) => t.value === brush)?.label}". Click vào chữ cái đầu hàng để tô cả hàng.`}
        </span>
      </div>

      {/* Matrix Grid Canvas */}
      <div className="seat-scroll" style={{ userSelect: 'none' }}>
        <div className="seat-grid">
          {/* Curved Screen Element */}
          <div
            className="seat-screen"
            style={{
              width: '100%',
              margin: '0 auto 16px auto',
              position: 'relative',
              fontWeight: 700
            }}
            aria-hidden="true"
          >
            MÀN HÌNH CHIẾU
          </div>

          {/* Rows & Columns */}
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
              {/* Row Header Button: Left */}
              <button
                type="button"
                className="seat-row-label"
                onClick={() => handlePaintRow(r)}
                title={`Bấm để ${mode === 'brush' ? `tô cả hàng ${r.label} thành ${brush}` : `xoay vòng loại ghế hàng ${r.label}`}`}
                style={{
                  background: 'color-mix(in srgb, var(--gold) 12%, var(--surface))',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  padding: '2px 0',
                  cursor: 'pointer',
                  color: 'var(--gold)',
                  fontWeight: 700,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 25%, var(--surface))'
                  e.currentTarget.style.borderColor = 'var(--gold)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 12%, var(--surface))'
                  e.currentTarget.style.borderColor = 'var(--line)'
                }}
              >
                {r.label}
              </button>

              {/* Seat Cells in Row */}
              <div
                className="seat-cells"
                style={{ gridTemplateColumns: `repeat(${columns}, 32px)` }}
              >
                {r.seats.map((seat) => {
                  const type = SEAT_TYPES.find((t) => t.value === seat.seatType)
                  return (
                    <button
                      key={seatKey(seat)}
                      type="button"
                      className={`seat seat-${seat.seatType}`}
                      style={{
                        gridColumn: seat.seatColumn,
                        transition: 'transform 0.1s ease, border-color 0.1s ease',
                        outline: 'none'
                      }}
                      onMouseDown={() => {
                        setIsMouseDown(true)
                        handleSeatClick(seat)
                      }}
                      onMouseEnter={() => handleSeatMouseEnter(seat)}
                      aria-label={`${seat.seatCode}: ${type?.label ?? seat.seatType}`}
                      title={`${seat.seatCode} (${type?.label ?? seat.seatType}) - Nhấp để đổi loại`}
                    >
                      {type?.mark}
                    </button>
                  )
                })}
              </div>

              {/* Row Header Button: Right */}
              <button
                type="button"
                className="seat-row-label"
                onClick={() => handlePaintRow(r)}
                title={`Bấm để ${mode === 'brush' ? `tô cả hàng ${r.label} thành ${brush}` : `xoay vòng loại ghế hàng ${r.label}`}`}
                style={{
                  background: 'color-mix(in srgb, var(--gold) 12%, var(--surface))',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  padding: '2px 0',
                  cursor: 'pointer',
                  color: 'var(--gold)',
                  fontWeight: 700,
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 25%, var(--surface))'
                  e.currentTarget.style.borderColor = 'var(--gold)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'color-mix(in srgb, var(--gold) 12%, var(--surface))'
                  e.currentTarget.style.borderColor = 'var(--line)'
                }}
              >
                {r.label}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
