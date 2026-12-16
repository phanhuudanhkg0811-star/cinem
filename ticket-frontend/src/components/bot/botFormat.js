// Pure helpers for the CinemBot widget: a small, safe markdown reader (no HTML
// is ever injected), friendly source labels, follow-up prompts and wait texts.

const BULLET = /^(\s*)[-*•+]\s+(.*)$/
const ORDERED = /^(\s*)(\d{1,3})[.)]\s+(.*)$/
const HEADING = /^\s{0,3}#{1,6}\s+(.*)$/
const TABLE_ROW = /^\s*\|.*\|\s*$/
const TABLE_DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())

/**
 * Split an answer into blocks: { type: 'p', lines }, { type: 'h', text },
 * { type: 'ul' | 'ol', items: [{ text, depth }], start } or
 * { type: 'table', head, rows }.
 */
export function parseBlocks(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let current = null

  const close = () => {
    current = null
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (!line.trim()) {
      close()
      continue
    }

    if (TABLE_ROW.test(line) && TABLE_DIVIDER.test(lines[index + 1] ?? '')) {
      const table = { type: 'table', head: cells(line), rows: [] }
      index += 2
      while (index < lines.length && TABLE_ROW.test(lines[index])) {
        table.rows.push(cells(lines[index]))
        index += 1
      }
      index -= 1
      blocks.push(table)
      close()
      continue
    }

    const heading = line.match(HEADING)
    if (heading) {
      blocks.push({ type: 'h', text: heading[1].trim() })
      close()
      continue
    }

    const bullet = line.match(BULLET)
    const ordered = bullet ? null : line.match(ORDERED)
    if (bullet || ordered) {
      const type = bullet ? 'ul' : 'ol'
      const indent = (bullet ? bullet[1] : ordered[1]).replace(/\t/g, '  ').length
      const item = { text: (bullet ? bullet[2] : ordered[3]).trim(), depth: indent >= 2 ? 1 : 0 }
      // A nested item keeps the list it belongs to, whatever its marker.
      if (current && (current.type === type || (item.depth > 0 && current.type !== 'p'))) {
        current.items.push(item)
      } else {
        current = { type, items: [item], start: ordered ? Number(ordered[2]) : 1 }
        blocks.push(current)
      }
      continue
    }

    if (current && (current.type === 'ul' || current.type === 'ol')) {
      // A wrapped line continues the previous item.
      const last = current.items[current.items.length - 1]
      last.text = `${last.text} ${line.trim()}`
      continue
    }

    if (current?.type === 'p') {
      current.lines.push(line.trim())
    } else {
      current = { type: 'p', lines: [line.trim()] }
      blocks.push(current)
    }
  }

  return blocks
}

const INLINE = /\*\*(.+?)\*\*|__(.+?)__|`([^`]+)`|\[(\d{1,2}(?:\s*[,;]\s*\d{1,2})*)\]|(?<![\w*])\*(?![\s*])(.+?)(?<![\s*])\*(?![\w*])/g

/**
 * Inline tokens: { type: 'text' | 'strong' | 'em' | 'code', ... } and
 * { type: 'cite', numbers }. Strong and em keep their own children.
 */
export function parseInline(text) {
  const source = String(text ?? '')
  const tokens = []
  let last = 0
  for (const match of source.matchAll(INLINE)) {
    if (match.index > last) tokens.push({ type: 'text', text: source.slice(last, match.index) })
    const [, strong, strongAlt, code, cite, em] = match
    if (strong !== undefined || strongAlt !== undefined) {
      tokens.push({ type: 'strong', children: parseInline(strong ?? strongAlt) })
    } else if (code !== undefined) {
      tokens.push({ type: 'code', text: code })
    } else if (cite !== undefined) {
      tokens.push({ type: 'cite', numbers: cite.split(/[,;]/).map((part) => Number(part.trim())) })
    } else {
      tokens.push({ type: 'em', children: parseInline(em) })
    }
    last = match.index + match[0].length
  }
  if (last < source.length) tokens.push({ type: 'text', text: source.slice(last) })
  return tokens
}

const CITATION = /\s?\[(\d{1,2}(?:\s*[,;]\s*\d{1,2})*)\]/g

/**
 * Keep each citation only where it first appears: answers often repeat the
 * same [1] at the end of every line of a list.
 */
export function dedupeCitations(text) {
  const seen = new Set()
  return String(text ?? '').replace(CITATION, (match, list) => {
    const numbers = list.split(/[,;]/).map((part) => Number(part.trim()))
    const fresh = numbers.filter((number) => !seen.has(number))
    fresh.forEach((number) => seen.add(number))
    if (fresh.length === 0) return ''
    return fresh.length === numbers.length ? match : `${match.startsWith(' ') ? ' ' : ''}[${fresh.join(', ')}]`
  })
}

/** The answer as plain text, for copying: no markdown marks or citations. */
export function toPlainText(text) {
  return String(text ?? '')
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(CITATION, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^(\s*)[*•+]\s+/gm, '$1- ')
    .trim()
}

/** Source kinds, keyed by the RAG source_type. */
export const SOURCE_KINDS = {
  showtimes: 'Lịch chiếu',
  price: 'Bảng giá',
  seats: 'Ghế trống',
  review: 'Đánh giá khán giả',
  movie: 'Thông tin phim',
  policy: 'Chính sách',
  other: 'Dữ liệu Cinem'
}

const KIND_BY_TYPE = {
  API_SHOWTIMES: 'showtimes',
  SHOWTIME_LIST: 'showtimes',
  API_DYNAMIC_PRICE: 'price',
  PRICING: 'price',
  API_SEAT_AVAILABILITY: 'seats',
  REVIEW: 'review',
  MOVIE: 'movie',
  MOVIE_LIST: 'movie',
  KNOWLEDGE: 'policy',
  FILE: 'policy'
}

export function sourceKind(source) {
  return KIND_BY_TYPE[String(source?.source_type ?? '').toUpperCase()] ?? 'other'
}

/** Accents off, lower case: "Giá vé" -> "gia ve". */
export function fold(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
}

const has = (text, words) => words.some((word) => new RegExp(`(?<![a-z])${word}(?![a-z])`).test(text))

/** What the bot is probably looking up for this question. */
export function questionTopic(question) {
  const text = fold(question)
  if (has(text, ['ghe', 'cho ngoi', 'con cho'])) return 'seats'
  // Before price: "đánh giá" folds to "danh gia", which contains "gia".
  if (has(text, ['review', 'danh gia', 'nhan xet', 'khen', 'diem', 'may sao'])) return 'review'
  if (has(text, ['gia', 'bao nhieu tien', 'mat bao nhieu', 'tien ve'])) return 'price'
  if (has(text, ['hoan', 'doi ve', 'huy ve', 'chinh sach', 'thanh toan', 'quy dinh', 'the thanh vien'])) return 'policy'
  if (has(text, ['lich', 'suat', 'chieu', 'may gio', 'gio nao', 'hom nay', 'ngay mai', 'toi nay'])) return 'showtimes'
  return 'other'
}

const WAIT_TEXTS = {
  seats: 'CinemBot đang kiểm tra ghế trống',
  price: 'CinemBot đang tra bảng giá',
  policy: 'CinemBot đang tra chính sách',
  review: 'CinemBot đang đọc đánh giá khán giả',
  showtimes: 'CinemBot đang tra lịch chiếu',
  other: 'CinemBot đang suy nghĩ'
}

/** The line shown while waiting; long waits say so instead of looking stuck. */
export function waitingText(question, elapsedMs = 0) {
  if (elapsedMs >= 8000) return 'Câu này cần tra kỹ hơn, bạn đợi mình chút nhé'
  return WAIT_TEXTS[questionTopic(question)]
}

const FOLLOW_UPS = {
  showtimes: ['Còn ghế trống không?', 'Giá vé bao nhiêu?', 'Phim này được đánh giá thế nào?'],
  seats: ['Giá vé bao nhiêu?', 'Còn suất chiếu nào khác không?'],
  price: ['Hôm nay chiếu phim gì?', 'Chính sách hoàn vé thế nào?'],
  review: ['Phim này chiếu lúc mấy giờ?', 'Phim nào được đánh giá cao nhất?'],
  movie: ['Phim này chiếu lúc mấy giờ?', 'Khán giả nhận xét gì về phim này?'],
  policy: ['Hôm nay chiếu phim gì?', 'Giá vé bao nhiêu?'],
  other: ['Hôm nay chiếu phim gì?', 'Phim nào được đánh giá cao nhất?']
}

const SEAT_CHOICES = [
  ['standard', 'Ghế Standard'],
  ['vip', 'Ghế VIP'],
  ['sweetbox', 'Ghế Sweetbox']
]

/** The bot asked something back ("cho biết loại ghế...") instead of answering. */
export function isClarification(botMessage) {
  if ((botMessage.sources ?? []).length > 0) return false
  const text = fold(botMessage.text)
  return /vui long cho biet|ban muon|ban hoi ve|cho minh biet/.test(text) || text.trim().endsWith('?')
}

/** Up to three next questions that fit what was just answered. */
export function followUpPrompts(botMessage, question = '') {
  if (!botMessage || botMessage.isError) return []
  if (isClarification(botMessage)) {
    // Offer the choices the bot asked for; otherwise let the person answer.
    const text = fold(botMessage.text)
    const seats = SEAT_CHOICES.filter(([word]) => text.includes(word)).map(([, label]) => label)
    return seats.length >= 2 ? seats : []
  }
  const kinds = (botMessage.sources ?? []).map(sourceKind).filter((kind) => kind !== 'other')
  const topic = kinds[0] ?? questionTopic(question)
  const asked = fold(question).trim()
  return FOLLOW_UPS[topic].filter((prompt) => fold(prompt) !== asked).slice(0, 3)
}

const pad = (value) => String(value).padStart(2, '0')

/** "14:05" today, "15/12 14:05" on another day. */
export function formatMessageTime(timestamp, now = new Date()) {
  if (!Number.isFinite(timestamp)) return ''
  const date = new Date(timestamp)
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  if (date.toDateString() === now.toDateString()) return time
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${time}`
}
