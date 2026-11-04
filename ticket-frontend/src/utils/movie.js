const VN_TZ = 'Asia/Ho_Chi_Minh'

export const STATUS_LABELS = {
  NOW_SHOWING: 'Đang chiếu',
  COMING_SOON: 'Sắp chiếu',
  ARCHIVED: 'Đã lưu trữ'
}

export const AGE_RATINGS = ['P', 'K', 'T13', 'T16', 'T18']
export const FORMATS = ['2D', '3D', 'IMAX']

const PLACEHOLDER_POSTER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">' +
      '<rect width="400" height="600" fill="#202D45"/>' +
      '<g fill="none" stroke="#9CA3AF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="120" y="240" width="160" height="120" rx="14"/><path d="m170 280 60 20-60 20z"/></g>' +
      '</svg>'
  )

export function posterOf(movie) {
  return movie?.posterUrl || PLACEHOLDER_POSTER
}

// Extracts a YouTube video id from watch, youtu.be, embed or shorts links. Returns '' when none.
export function youtubeId(url) {
  if (!url || typeof url !== 'string') return ''
  const value = url.trim()
  if (/^[\w-]{11}$/.test(value)) return value
  try {
    const u = new URL(value)
    const host = u.hostname.replace(/^www\./, '')
    let id = ''
    if (host === 'youtu.be') {
      id = u.pathname.slice(1).split('/')[0]
    } else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      id = u.searchParams.get('v') || ''
      if (!id) {
        const m = u.pathname.match(/^\/(?:embed|shorts|v|live)\/([\w-]+)/)
        id = m ? m[1] : ''
      }
    }
    return /^[\w-]{6,20}$/.test(id) ? id : ''
  } catch {
    return ''
  }
}

export function formatDuration(minutes) {
  const total = Number(minutes)
  if (!total || total < 0) return ''
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} phút`
  return m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`
}

// 'YYYY-MM-DD' -> 'dd/mm/yyyy'
export function formatReleaseDate(iso) {
  if (!iso) return ''
  const [y, m, d] = String(iso).slice(0, 10).split('-')
  return y && m && d ? `${d}/${m}/${y}` : ''
}

export function formatTime(isoInstant) {
  if (!isoInstant) return ''
  return new Date(isoInstant).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TZ
  })
}

export function formatPrice(value) {
  if (value === null || value === undefined) return ''
  return `${Number(value).toLocaleString('vi-VN')}đ`
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

// The next `count` calendar days in Vietnam time, starting today.
export function buildDays(count = 7, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ }).format(now)
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d + i))
    return {
      iso: date.toISOString().slice(0, 10),
      weekday: i === 0 ? 'Hôm nay' : WEEKDAYS[date.getUTCDay()],
      day: String(date.getUTCDate()).padStart(2, '0'),
      month: String(date.getUTCMonth() + 1).padStart(2, '0')
    }
  })
}

// Whole days from today (Vietnam time) until an ISO date; negative when already past.
export function daysUntil(iso, now = new Date()) {
  if (!iso) return 0
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ }).format(now)
  const toUtc = (value) => {
    const [y, m, d] = value.slice(0, 10).split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(iso) - toUtc(today)) / 864e5)
}
