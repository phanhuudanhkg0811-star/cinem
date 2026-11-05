import { buildDays } from './movie'

// All schedule maths is done on absolute instants anchored to +07:00 (Asia/Ho_Chi_Minh has no DST),
// so it never depends on the browser time zone.
export const TIMELINE_START_HOUR = 8
export const TIMELINE_END_HOUR = 25
export const TIMELINE_MINUTES = (TIMELINE_END_HOUR - TIMELINE_START_HOUR) * 60
export const BUFFER_MINUTES = 15

export const SHOWTIME_STATUS_LABELS = {
  SCHEDULED: 'Đã lên lịch',
  OPEN_BOOKING: 'Đang mở bán',
  CANCELLED: 'Đã hủy',
  COMPLETED: 'Đã chiếu'
}

export const todayVN = () => buildDays(1)[0].iso

// 'YYYY-MM-DD' + 'HH:mm' in Vietnam time -> epoch ms
export const toInstantMs = (date, time) => Date.parse(`${date}T${time}:00+07:00`)

// Minutes between 08:00 of `date` (Vietnam time) and the ISO instant.
export const minutesFromTimelineStart = (isoInstant, date) =>
  (Date.parse(isoInstant) - toInstantMs(date, `${String(TIMELINE_START_HOUR).padStart(2, '0')}:00`)) / 60000

export function shiftDate(date, days) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export const hourLabel = (hour) => `${String(hour % 24).padStart(2, '0')}:00`
