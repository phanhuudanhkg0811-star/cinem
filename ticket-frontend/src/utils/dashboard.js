import { shiftDate, todayVN } from './schedule'

// Mirrors the backend rule: a range covers at most 92 calendar days, both ends included.
export const MAX_RANGE_DAYS = 92
export const QUICK_RANGES = [7, 30]
// Genres beyond this many fold into one "Khác" slice so the donut stays readable.
export const MAX_GENRE_SLICES = 5
export const OTHER_GENRE_KEY = 'other'

// Last `days` Vietnam calendar days, today included.
export function lastDays(days) {
  const to = todayVN()
  return { from: shiftDate(to, -(days - 1)), to }
}

const dayNumber = (isoDate) => Date.parse(`${isoDate}T00:00:00Z`) / 86400000

// Inclusive day count of a range, e.g. 2026-11-02..2026-11-08 -> 7.
export const rangeLength = ({ from, to }) => dayNumber(to) - dayNumber(from) + 1

// Vietnamese validation message for a range, or '' when it can be sent.
export function rangeError({ from, to }) {
  if (!from || !to) return 'Vui lòng chọn đủ ngày bắt đầu và ngày kết thúc.'
  if (from > to) return 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'
  if (rangeLength({ from, to }) > MAX_RANGE_DAYS) return `Khoảng thời gian tối đa là ${MAX_RANGE_DAYS} ngày.`
  return ''
}

// The quick-range button (7 / 30) that matches the range, or null.
export function activeQuickRange(range) {
  return QUICK_RANGES.find((days) => {
    const preset = lastDays(days)
    return preset.from === range.from && preset.to === range.to
  }) ?? null
}

// Round axis ticks (0, 10 Tr, 20 Tr, ...) covering `max`: step is 1, 2, 2.5 or 5 x 10^n.
export function niceTicks(max, count = 4) {
  if (!(max > 0)) return [0, 1]
  const raw = max / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)
  const ticks = []
  for (let value = 0; value < max + step; value += step) ticks.push(value)
  return ticks
}

// Top genres by tickets, then one "Khác" slice for the rest (input is already sorted desc).
export function foldGenres(genres = []) {
  const head = genres.slice(0, MAX_GENRE_SLICES).map((g) => ({ key: String(g.genreId), ...g }))
  const tail = genres.slice(MAX_GENRE_SLICES)
  if (!tail.length) return head
  return [
    ...head,
    {
      key: OTHER_GENRE_KEY,
      name: `Khác (${tail.length} thể loại)`,
      ticketsSold: tail.reduce((sum, g) => sum + g.ticketsSold, 0),
      share: tail.reduce((sum, g) => sum + g.share, 0)
    }
  ]
}
