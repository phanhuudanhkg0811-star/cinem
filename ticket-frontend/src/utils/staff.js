export const STAFF_ROLES = ['ROLE_STAFF', 'ROLE_ADMIN']

export const STAFF_HOME = '/staff/checkin'

const GATE_STORAGE_KEY = 'cinem_staff_gate'

export function readSavedGate() {
  try {
    return localStorage.getItem(GATE_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function saveGate(gate) {
  try {
    if (gate) {
      localStorage.setItem(GATE_STORAGE_KEY, gate)
    } else {
      localStorage.removeItem(GATE_STORAGE_KEY)
    }
  } catch {
    // storage unavailable: the gate name only lives for this page view
  }
}

export const OUTCOME_LABELS = {
  ADMITTED: 'Hợp lệ',
  ALREADY_USED: 'Vé đã sử dụng',
  TOO_EARLY: 'Chưa tới giờ',
  TOO_LATE: 'Quá giờ',
  INVALID_QR: 'QR không hợp lệ',
  NOT_FOUND: 'Không tìm thấy vé',
  TICKET_CANCELLED: 'Vé đã hủy',
  SHOWTIME_CANCELLED: 'Suất chiếu đã hủy',
  ORDER_NOT_PAID: 'Chưa thanh toán'
}

const VN_DATE_TIME = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit'
})

const VN_TIME = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})

export function formatShowtime(instant) {
  return instant ? VN_DATE_TIME.format(new Date(instant)) : '—'
}

export function formatClock(instant) {
  return instant ? VN_TIME.format(new Date(instant)) : '—'
}

export const ROOM_TYPE_LABELS = {
  ROOM_2D: '2D',
  ROOM_3D: '3D',
  ROOM_IMAX: 'IMAX'
}
