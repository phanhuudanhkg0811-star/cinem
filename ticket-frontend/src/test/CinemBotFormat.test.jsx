import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BotMarkdown } from '../components/bot/BotMarkdown'
import { BotMessageBubble } from '../components/bot/BotMessageBubble'
import {
  dedupeCitations,
  followUpPrompts,
  formatMessageTime,
  parseBlocks,
  parseInline,
  questionTopic,
  sourceKind,
  toPlainText,
  waitingText
} from '../components/bot/botFormat'

describe('parseBlocks', () => {
  it('splits paragraphs, bullet and numbered lists', () => {
    const blocks = parseBlocks('Hôm nay có 2 phim:\n- **Rosetta**: 11:00\n* Dune: 13:30\n\n1. Mở app\n2. Chọn ghế')
    expect(blocks.map((block) => block.type)).toEqual(['p', 'ul', 'ol'])
    expect(blocks[1].items.map((item) => item.text)).toEqual(['**Rosetta**: 11:00', 'Dune: 13:30'])
    expect(blocks[2].items).toHaveLength(2)
  })

  it('keeps nested items and wrapped lines in their list', () => {
    const [list] = parseBlocks('- Rosetta\n  - 11:00 (2D)\n  tiếp dòng\n- Dune')
    expect(list.items).toEqual([
      { text: 'Rosetta', depth: 0 },
      { text: '11:00 (2D) tiếp dòng', depth: 1 },
      { text: 'Dune', depth: 0 }
    ])
  })

  it('reads headings and tables', () => {
    const blocks = parseBlocks('### Lịch chiếu\n| Phim | Giờ |\n|---|---|\n| Rosetta | 11:00 |\n| Dune | 13:30 |')
    expect(blocks[0]).toEqual({ type: 'h', text: 'Lịch chiếu' })
    expect(blocks[1]).toEqual({ type: 'table', head: ['Phim', 'Giờ'], rows: [['Rosetta', '11:00'], ['Dune', '13:30']] })
  })
})

describe('parseInline', () => {
  it('reads bold, italic, code and citations', () => {
    expect(parseInline('**Rosetta** *mới* `2D` [1] [2, 3]')).toEqual([
      { type: 'strong', children: [{ type: 'text', text: 'Rosetta' }] },
      { type: 'text', text: ' ' },
      { type: 'em', children: [{ type: 'text', text: 'mới' }] },
      { type: 'text', text: ' ' },
      { type: 'code', text: '2D' },
      { type: 'text', text: ' ' },
      { type: 'cite', numbers: [1] },
      { type: 'text', text: ' ' },
      { type: 'cite', numbers: [2, 3] }
    ])
  })

  it('leaves a lone asterisk and math alone', () => {
    expect(parseInline('Giá 2 * 3 = 6')).toEqual([{ type: 'text', text: 'Giá 2 * 3 = 6' }])
  })
})

describe('BotMarkdown', () => {
  it('renders markdown as elements and never as HTML', () => {
    const { container } = render(<BotMarkdown text={'**Rosetta** <img src=x onerror=alert(1)>\n- 11:00'} citations={new Set()} />)
    expect(container.querySelector('strong').textContent).toBe('Rosetta')
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(container.querySelectorAll('li')).toHaveLength(1)
  })

  it('makes known citations clickable and leaves unknown ones as text', () => {
    const cited = []
    render(<BotMarkdown text="Có suất 11:00 [1], giá [9]." citations={new Set([1])} onCite={(n) => cited.push(n)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Xem nguồn 1' }))
    expect(cited).toEqual([1])
    expect(screen.queryByRole('button', { name: 'Xem nguồn 9' })).toBeNull()
    expect(screen.getByText(/giá \[9\]/)).toBeTruthy()
  })
})

describe('BotMessageBubble', () => {
  const message = {
    id: 'bot-1',
    role: 'bot',
    text: 'Rosetta chiếu lúc **11:00** [1].',
    sources: [
      { citation: 1, source_type: 'API_SHOWTIMES', label: 'Lịch chiếu Rosetta', score: 0.87, text: '11:00 2D' }
    ],
    isError: false,
    timestamp: Date.now()
  }

  it('shows a friendly source kind instead of the similarity score', () => {
    render(<BotMessageBubble message={message} />)
    fireEvent.click(screen.getByRole('button', { name: /Nguồn/ }))
    expect(screen.getAllByText('Lịch chiếu').length).toBeGreaterThan(0)
    expect(screen.queryByText(/Độ tương đồng/)).toBeNull()
    expect(screen.queryByText(/87%/)).toBeNull()
  })

  it('opens and highlights the cited source when [1] is clicked', () => {
    const { container } = render(<BotMessageBubble message={message} />)
    expect(container.querySelector('.bot-sources__list')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Xem nguồn 1' }))
    expect(container.querySelector('.bot-sources__item.is-active')?.textContent).toContain('Lịch chiếu Rosetta')
  })
})

describe('helpers', () => {
  it('maps every RAG source type to a kind', () => {
    expect(sourceKind({ source_type: 'API_SHOWTIMES' })).toBe('showtimes')
    expect(sourceKind({ source_type: 'SHOWTIME_LIST' })).toBe('showtimes')
    expect(sourceKind({ source_type: 'API_DYNAMIC_PRICE' })).toBe('price')
    expect(sourceKind({ source_type: 'PRICING' })).toBe('price')
    expect(sourceKind({ source_type: 'API_SEAT_AVAILABILITY' })).toBe('seats')
    expect(sourceKind({ source_type: 'REVIEW' })).toBe('review')
    expect(sourceKind({ source_type: 'MOVIE_LIST' })).toBe('movie')
    expect(sourceKind({ source_type: 'KNOWLEDGE' })).toBe('policy')
    expect(sourceKind({})).toBe('other')
  })

  it('guesses the topic of a question', () => {
    expect(questionTopic('Suất 19h còn ghế không?')).toBe('seats')
    expect(questionTopic('Giá vé VIP tối nay?')).toBe('price')
    expect(questionTopic('Chính sách hoàn vé?')).toBe('policy')
    expect(questionTopic('Phim nào được đánh giá cao nhất?')).toBe('review')
    expect(questionTopic('Hôm nay chiếu phim gì?')).toBe('showtimes')
    expect(questionTopic('Còn thứ 7 thì sao?')).toBe('other')
  })

  it('says what is being looked up, and admits a long wait', () => {
    expect(waitingText('Hôm nay chiếu phim gì?')).toBe('CinemBot đang tra lịch chiếu')
    expect(waitingText('Hôm nay chiếu phim gì?', 9000)).toMatch(/đợi mình chút/)
  })

  it('suggests next questions from the answer sources', () => {
    const reply = { role: 'bot', sources: [{ source_type: 'API_SHOWTIMES' }] }
    expect(followUpPrompts(reply, 'Rosetta chiếu mấy giờ?')).toContain('Còn ghế trống không?')
    expect(followUpPrompts({ ...reply, isError: true })).toEqual([])
    expect(followUpPrompts({ role: 'bot', text: 'Có 7 phim.', sources: [] }, 'Hôm nay chiếu phim gì?')).not.toContain('Hôm nay chiếu phim gì?')
  })

  it('offers the choices the bot asked for, or nothing', () => {
    const askSeat = { role: 'bot', text: 'Bạn vui lòng cho biết loại ghế cần báo giá, ví dụ Standard, VIP hoặc Sweetbox.', sources: [] }
    expect(followUpPrompts(askSeat, 'Giá vé phim Rosetta bao nhiêu?')).toEqual(['Ghế Standard', 'Ghế VIP', 'Ghế Sweetbox'])
    const askMovie = { role: 'bot', text: 'Bạn muốn xem lịch chiếu của phim nào?', sources: [] }
    expect(followUpPrompts(askMovie, 'Lịch chiếu?')).toEqual([])
  })

  it('shows each citation only where it first appears', () => {
    expect(dedupeCitations('Lịch chiếu [1]:\n- Rosetta [1]\n- Dune [1, 2]\n- Odyssey [2]')).toBe(
      'Lịch chiếu [1]:\n- Rosetta\n- Dune [2]\n- Odyssey'
    )
  })

  it('copies plain text without markdown or citations', () => {
    expect(toPlainText('**Rosetta** chiếu 11:00 [1].\n* Dune [2, 3]')).toBe('Rosetta chiếu 11:00.\n- Dune')
  })

  it('formats the send time', () => {
    const now = new Date(2026, 11, 16, 15, 0)
    expect(formatMessageTime(new Date(2026, 11, 16, 9, 5).getTime(), now)).toBe('09:05')
    expect(formatMessageTime(new Date(2026, 11, 15, 9, 5).getTime(), now)).toBe('15/12 09:05')
    expect(formatMessageTime(undefined, now)).toBe('')
  })
})
