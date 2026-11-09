// Display formatting shared by admin pages. All output is Vietnamese (vi-VN).

const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const VND_COMPACT = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 })
const INTEGER = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
const PERCENT = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })
// ISO dates are calendar days, so format them in UTC to stay independent of the browser zone.
const SHORT_DATE = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const LONG_DATE = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC'
})

const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)

// 1250000 -> '1.250.000 ₫'
export const formatVnd = (value) => VND.format(toNumber(value))

// 30000000 -> '30 Tr' (axis ticks)
export const formatCompact = (value) => VND_COMPACT.format(toNumber(value))

// 1164 -> '1.164'
export const formatNumber = (value) => INTEGER.format(toNumber(value))

// 0.75 -> '75%', 0.4608 -> '46,1%'
export const formatPercent = (ratio) => PERCENT.format(toNumber(ratio))

const isoToDate = (isoDate) => {
  const [y, m, d] = String(isoDate).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

// Some ICU builds print '08-11' for vi-VN, so the separator is fixed from the parts.
const dayMonth = (isoDate) => {
  const parts = Object.fromEntries(SHORT_DATE.formatToParts(isoToDate(isoDate)).map((p) => [p.type, p.value]))
  return `${parts.day}/${parts.month}`
}

// '2026-11-08' -> '08/11'
export const formatShortDate = (isoDate) => (isoDate ? dayMonth(isoDate) : '')

// '2026-11-08' -> '08/11/2026'
export const formatLongDate = (isoDate) => (isoDate ? LONG_DATE.format(isoToDate(isoDate)) : '')
