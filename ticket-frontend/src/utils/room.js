export const ROOM_TYPE_LABELS = {
  ROOM_2D: 'Phòng 2D',
  ROOM_3D: 'Phòng 3D',
  ROOM_IMAX: 'Phòng IMAX'
}

export const ROOM_STATUS_LABELS = {
  ACTIVE: 'Hoạt động',
  MAINTENANCE: 'Bảo trì'
}

// `mark` is a non-colour cue drawn on the seat so types stay distinguishable without colour.
export const SEAT_TYPES = [
  { value: 'STANDARD', label: 'Thường', mark: '' },
  { value: 'VIP', label: 'VIP', mark: 'V' },
  { value: 'SWEETBOX', label: 'Sweetbox', mark: 'S' },
  { value: 'BLOCKED', label: 'Khóa', mark: '✕' }
]

export const MAX_ROWS = 26
export const MAX_COLUMNS = 30

// 1 -> A ... 26 -> Z
export const rowLabel = (row) => String.fromCharCode(64 + row)

export const seatKey = (seat) => seat.id ?? `${seat.seatRow}-${seat.seatColumn}`

// Builds an in-memory grid of STANDARD seats with codes like A01.
export function buildGrid(rows, columns) {
  const seats = []
  for (let r = 1; r <= rows; r += 1) {
    for (let c = 1; c <= columns; c += 1) {
      seats.push({
        seatRow: rowLabel(r),
        seatColumn: c,
        seatCode: `${rowLabel(r)}${String(c).padStart(2, '0')}`,
        seatType: 'STANDARD'
      })
    }
  }
  return seats
}

export const CYCLE_SEAT_TYPES = ['STANDARD', 'VIP', 'SWEETBOX', 'BLOCKED']

export function getNextSeatType(currentType) {
  const index = CYCLE_SEAT_TYPES.indexOf(currentType)
  if (index === -1 || index === CYCLE_SEAT_TYPES.length - 1) {
    return CYCLE_SEAT_TYPES[0]
  }
  return CYCLE_SEAT_TYPES[index + 1]
}

export function countByType(seats) {
  const counts = { STANDARD: 0, VIP: 0, SWEETBOX: 0, BLOCKED: 0 }
  seats.forEach((s) => {
    counts[s.seatType] = (counts[s.seatType] ?? 0) + 1
  })
  return counts
}
