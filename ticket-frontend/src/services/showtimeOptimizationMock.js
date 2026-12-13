import { getCurrentWeekStart, validateWeekStart } from '../utils/showtimeOptimizationValidation'

const ROOMS = [
  { id: 1, name: 'Phòng 1', format: '2D', basePrice: 90000 },
  { id: 2, name: 'Phòng 2', format: '3D', basePrice: 110000 },
  { id: 3, name: 'IMAX', format: 'IMAX', basePrice: 150000 }
]

const MOVIES = [
  { id: 101, title: 'Dải ngân hà cuối cùng', format: '2D', baseOccupancy: 0.78 },
  { id: 102, title: 'Khu rừng bí ẩn', format: '3D', baseOccupancy: 0.64 },
  { id: 103, title: 'Chuyện tình tháng Sáu', format: 'IMAX', baseOccupancy: 0.55 },
  { id: 104, title: 'Đêm không ngủ', format: '2D', baseOccupancy: 0.48 }
]

const SLOTS = ['10:00', '14:00', '18:30', '21:30']
const SEEDED_SHOWTIME_ID = 7001
const FIRST_MOCK_SHOWTIME_ID = 9000
const appliedShowtimes = new Map()
let nextMockShowtimeId = FIRST_MOCK_SHOWTIME_ID

function addDays(date, days) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

function toUtcIso(date, time) {
  return new Date(`${date}T${time}:00+07:00`).toISOString()
}

function addMinutes(isoInstant, minutes) {
  return new Date(Date.parse(isoInstant) + minutes * 60 * 1000).toISOString()
}

function showtimeKey(date, roomId, startTime) {
  return `${date}|${roomId}|${String(startTime).slice(0, 5)}`
}

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 })
}

function validateApplyItems(items, now = Date.now()) {
  const hasPastItem = items.some((item) => {
    const startAt = item.startAt || toUtcIso(item.date, item.startTime)
    return Date.parse(startAt) <= now
  })

  if (hasPastItem) return 'Không thể tạo suất chiếu trong quá khứ.'

  const hasInvalidFormat = items.some((item) => {
    const movie = MOVIES.find((candidate) => candidate.id === item.movieId)
    const room = ROOMS.find((candidate) => candidate.id === item.roomId)

    return movie && room && movie.format !== room.format
  })

  return hasInvalidFormat ? 'Phim không tương thích với định dạng của phòng.' : ''
}

function scheduleItemFromProposal(item, showtimeId) {
  const startTime = item.startAt || toUtcIso(item.date, item.startTime)
  const endTime = item.endAt || addMinutes(startTime, 120)

  return {
    id: showtimeId,
    movieId: item.movieId,
    movieTitle: item.movieTitle,
    roomId: item.roomId,
    roomName: item.roomName,
    format: item.format,
    startTime,
    endTime,
    blockedUntil: addMinutes(endTime, 15),
    basePrice: Number(item.basePrice),
    status: 'SCHEDULED'
  }
}

function enforceMovieCap(items) {
  let result = items
  let cap = null

  while (true) {
    const nextCap = Math.max(1, Math.floor(0.5 * result.length))
    if (cap !== null && nextCap >= cap) return result
    cap = nextCap

    const counts = new Map()
    result = result.filter((item) => {
      if (item.locked) {
        counts.set(item.movieId, (counts.get(item.movieId) || 0) + 1)
        return true
      }

      const count = counts.get(item.movieId) || 0
      if (count >= cap) return false
      counts.set(item.movieId, count + 1)
      return true
    })
  }
}

function validateDailyCap(items) {
  const byDate = new Map()
  items.forEach((item) => {
    const dateItems = byDate.get(item.date) || []
    dateItems.push(item)
    byDate.set(item.date, dateItems)
  })

  for (const [date, dateItems] of byDate.entries()) {
    const counts = new Map()
    dateItems.forEach((item) => counts.set(item.movieId, (counts.get(item.movieId) || 0) + 1))
    const cap = Math.max(1, Math.floor(0.5 * dateItems.length))
    const violatingMovie = [...counts.entries()].find(([, count]) => count > cap)
    if (violatingMovie) {
      return `Ngày ${date}: phim ${violatingMovie[0]} vượt giới hạn ${cap} suất/ngày.`
    }
  }

  return ''
}

function buildProposal(weekStart, now = Date.now()) {
  const items = []
  const isCurrentWeek = weekStart === getCurrentWeekStart()

  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    const date = addDays(weekStart, dayIndex)
    const dayItems = []
    ROOMS.forEach((room, roomIndex) => {
      const compatibleMovies = MOVIES.filter((movie) => movie.format === room.format)

      if (compatibleMovies.length === 0) return

      SLOTS.forEach((startTime, slotIndex) => {
        const movie = compatibleMovies[(dayIndex + roomIndex + slotIndex) % compatibleMovies.length]
        const seededLocked = dayIndex === 0 && roomIndex === 0 && startTime === '18:30'
        const applied = appliedShowtimes.get(showtimeKey(date, room.id, startTime))
        const locked = seededLocked || Boolean(applied)
        const startAt = toUtcIso(date, startTime)

        if (isCurrentWeek && !locked && Date.parse(startAt) <= now) return
        const predictedOccupancy = Math.min(
          0.96,
          Math.max(0.22, movie.baseOccupancy + ((dayIndex + slotIndex) % 3) * 0.04)
        )
        const endHour = Number(startTime.slice(0, 2)) + 2
        const endTime = `${String(endHour % 24).padStart(2, '0')}:${startTime.slice(3)}`

        dayItems.push({
          showtimeId: applied?.showtimeId ?? (seededLocked ? SEEDED_SHOWTIME_ID : null),
          movieId: movie.id,
          movieTitle: movie.title,
          roomId: room.id,
          roomName: room.name,
          format: movie.format,
          date,
          startTime,
          startAt,
          endAt: toUtcIso(date, endTime),
          basePrice: room.basePrice,
          predictedOccupancy,
          expectedRevenue: Math.round(predictedOccupancy * 120 * room.basePrice),
          topFactors: [
            { label: startTime === '18:30' ? 'Cuối tuần × 18:30' : `Khung ${startTime}`, contribution: 0.12 },
            { label: 'Độ mới của phim', contribution: 0.06 },
            { label: room.format === 'IMAX' ? 'Phòng IMAX' : 'Lấp đầy lịch sử', contribution: -0.03 }
          ],
          locked
        })
      })
    })
    items.push(...enforceMovieCap(dayItems))
  }

  return {
    weekStart,
    modelVersion: 'mock-uc17-v1',
    items,
    totalExpectedRevenue: items.filter((item) => !item.locked).reduce((total, item) => total + item.expectedRevenue, 0),
    baselineExpectedRevenue: 92000000,
    upliftPercent: 12.4,
    warnings: ["Phim 'Đêm không ngủ' chưa có lịch sử chiếu, dự báo theo thể loại."],
    explanation: 'Mock: các suất buổi tối và phòng có lịch sử lấp đầy tốt được ưu tiên trong đề xuất.'
  }
}

function buildHeatmap() {
  return {
    cells: Array.from({ length: 7 }, (_, dayIndex) =>
      SLOTS.map((slot, slotIndex) => ({
        dayOfWeek: dayIndex + 1,
        slot,
        avgOccupancy: Math.min(0.94, 0.42 + dayIndex * 0.025 + slotIndex * 0.1),
        samples: 12 + dayIndex + slotIndex
      }))
    ).flat()
  }
}

export async function mockGetScheduleProposal(weekStart, now = Date.now()) {
  const validationError = validateWeekStart(weekStart, getCurrentWeekStart())
  if (validationError) throw badRequest(validationError)
  return buildProposal(weekStart, now)
}

export async function mockApplySchedule(items, now = Date.now()) {
  const validationError = validateApplyItems(items, now)
  if (validationError) throw badRequest(validationError)
  const capError = validateDailyCap(items)
  if (capError) throw Object.assign(new Error(capError), { status: 409 })

  return items.map((item) => {
    const key = showtimeKey(item.date, item.roomId, item.startTime)
    const applied = appliedShowtimes.get(key)
    const showtimeId = applied?.showtimeId ?? nextMockShowtimeId++

    if (!applied) appliedShowtimes.set(key, { showtimeId })
    return scheduleItemFromProposal(item, showtimeId)
  })
}

// Keep stateful mock tests isolated without exposing reset behavior to the UI.
export function resetMockScheduleState() {
  appliedShowtimes.clear()
  nextMockShowtimeId = FIRST_MOCK_SHOWTIME_ID
}

export function mockGetHeatmap() {
  return Promise.resolve(buildHeatmap())
}

export function mockGetModelInfo() {
  return Promise.resolve({
    ready: true,
    version: 'mock-uc17-v1',
    trainedAt: '2026-12-08T10:00:00Z',
    maeTest: 0.05,
    maeBaseline: 0.12
  })
}

export { enforceMovieCap }
