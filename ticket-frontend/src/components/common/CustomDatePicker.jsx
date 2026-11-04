import { useState, useRef, useEffect } from 'react'
import { Icon } from './Icons'

const MONTHS_VI = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12'
]

const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function CustomDatePicker({
  value,
  onChange,
  placeholder = 'Chọn ngày sinh (dd/mm/yyyy)...',
  id,
  minYear = 1940,
  maxYear = new Date().getFullYear()
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  const [viewDate, setViewDate] = useState(() => {
    if (value) {
      const parts = value.split('-')
      if (parts.length === 3) {
        return new Date(+parts[0], +parts[1] - 1, +parts[2])
      }
    }
    return new Date(2000, 0, 1) // default to year 2000 for convenient birthday selection
  })

  const handleToggleOpen = () => {
    if (!isOpen && value) {
      const parts = value.split('-')
      if (parts.length === 3) {
        setViewDate(new Date(+parts[0], +parts[1] - 1, +parts[2]))
      }
    }
    setIsOpen((prev) => !prev)
  }

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const viewYear = viewDate.getFullYear()
  const viewMonth = viewDate.getMonth()

  // Format display string dd/mm/yyyy
  const formatDisplay = () => {
    if (!value) return ''
    const parts = value.split('-')
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`
    }
    return value
  }

  // Generate days in month
  const getDaysGrid = () => {
    const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7 // Monday = 0
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate()
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate()

    const days = []

    // Previous month filler days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        day: prevMonthDays - i,
        isCurrentMonth: false,
        monthOffset: -1
      })
    }

    // Current month days
    for (let i = 1; i <= totalDays; i++) {
      days.push({
        day: i,
        isCurrentMonth: true,
        monthOffset: 0
      })
    }

    // Next month filler days (complete 42 cells grid: 6 rows * 7 cols)
    const remaining = 42 - days.length
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        monthOffset: 1
      })
    }

    return days
  }

  const handleSelectDay = (dayObj) => {
    const targetDate = new Date(viewYear, viewMonth + dayObj.monthOffset, dayObj.day)
    const yyyy = targetDate.getFullYear()
    const mm = String(targetDate.getMonth() + 1).padStart(2, '0')
    const dd = String(targetDate.getDate()).padStart(2, '0')
    onChange(`${yyyy}-${mm}-${dd}`)
    setIsOpen(false)
  }

  const handlePrevMonth = () => {
    setViewDate(new Date(viewYear, viewMonth - 1, 1))
  }

  const handleNextMonth = () => {
    setViewDate(new Date(viewYear, viewMonth + 1, 1))
  }

  const handleYearChange = (newYear) => {
    setViewDate(new Date(+newYear, viewMonth, 1))
  }

  const handleMonthChange = (newMonth) => {
    setViewDate(new Date(viewYear, +newMonth, 1))
  }

  const yearsList = []
  for (let y = maxYear; y >= minYear; y--) {
    yearsList.push(y)
  }

  const isToday = (d) => {
    const today = new Date()
    return (
      d === today.getDate() &&
      viewMonth === today.getMonth() &&
      viewYear === today.getFullYear()
    )
  }

  const isSelected = (day, offset) => {
    if (!value) return false
    const parts = value.split('-')
    if (parts.length !== 3) return false
    const checkDate = new Date(viewYear, viewMonth + offset, day)
    const selDate = new Date(+parts[0], +parts[1] - 1, +parts[2])
    return (
      checkDate.getFullYear() === selDate.getFullYear() &&
      checkDate.getMonth() === selDate.getMonth() &&
      checkDate.getDate() === selDate.getDate()
    )
  }

  return (
    <div
      ref={containerRef}
      className={`custom-datepicker-container ${isOpen ? 'is-open' : ''}`}
      id={id}
      style={{ position: 'relative', width: '100%', zIndex: isOpen ? 60 : 1 }}
    >
      {/* Input Trigger */}
      <button
        type="button"
        onClick={handleToggleOpen}
        className="custom-datepicker-trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span style={{ color: value ? 'var(--text)' : 'var(--muted)', fontSize: 14 }}>
          {value ? formatDisplay() : placeholder}
        </span>
        <span style={{ color: 'var(--gold)', display: 'flex', alignItems: 'center' }}>
          <Icon name="calendar" />
        </span>
      </button>

      {/* Floating Calendar Popup */}
      {isOpen && (
        <div
          className="custom-datepicker-popover"
          role="dialog"
          aria-label="Lịch chọn ngày"
        >
          {/* Header Controls: Month & Year Dropdowns */}
          <div className="datepicker-header">
            <button
              type="button"
              className="datepicker-nav-btn"
              onClick={handlePrevMonth}
              aria-label="Tháng trước"
            >
              <Icon name="chevron-left" />
            </button>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {/* Quick Month Select */}
              <select
                className="datepicker-select"
                value={viewMonth}
                onChange={(e) => handleMonthChange(e.target.value)}
              >
                {MONTHS_VI.map((mName, idx) => (
                  <option key={idx} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>

              {/* Quick Year Select (Birth year picker) */}
              <select
                className="datepicker-select"
                value={viewYear}
                onChange={(e) => handleYearChange(e.target.value)}
              >
                {yearsList.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="datepicker-nav-btn"
              onClick={handleNextMonth}
              aria-label="Tháng sau"
            >
              <Icon name="chevron-right" />
            </button>
          </div>

          {/* Weekday Names */}
          <div className="datepicker-weekdays">
            {WEEKDAYS_VI.map((wd, i) => (
              <span key={i} className="datepicker-weekday">
                {wd}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="datepicker-grid">
            {getDaysGrid().map((cell, idx) => {
              const selected = isSelected(cell.day, cell.monthOffset)
              const today = cell.isCurrentMonth && isToday(cell.day)

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDay(cell)}
                  className={`datepicker-day-cell ${
                    !cell.isCurrentMonth ? 'adjacent-month' : ''
                  } ${selected ? 'selected' : ''} ${today ? 'today' : ''}`}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>

          {/* Footer Controls */}
          <div className="datepicker-footer">
            <button
              type="button"
              className="datepicker-action-btn"
              onClick={() => {
                const today = new Date()
                const yyyy = today.getFullYear()
                const mm = String(today.getMonth() + 1).padStart(2, '0')
                const dd = String(today.getDate()).padStart(2, '0')
                onChange(`${yyyy}-${mm}-${dd}`)
                setIsOpen(false)
              }}
            >
              Hôm nay
            </button>

            {value && (
              <button
                type="button"
                className="datepicker-action-btn"
                style={{ color: 'var(--crimson)' }}
                onClick={() => {
                  onChange('')
                  setIsOpen(false)
                }}
              >
                Xóa
              </button>
            )}

            <button
              type="button"
              className="datepicker-action-btn"
              style={{ color: 'var(--gold)', fontWeight: 700 }}
              onClick={() => setIsOpen(false)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
