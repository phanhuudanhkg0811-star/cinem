import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('../api/client', () => ({
  apiClient: { post: vi.fn(), get: vi.fn(), delete: vi.fn() }
}))

import { apiClient } from '../api/client'
import { askCinemBot } from '../services/botService'
import { buildBotHistory } from '../hooks/useCinemBot'

describe('buildBotHistory', () => {
  it('keeps recent successful turns as user/assistant, oldest first', () => {
    const messages = [
      { role: 'user', text: 'Phim Dune chiếu mấy giờ?' },
      { role: 'bot', text: 'Dune chiếu lúc 20:00 [1].' },
      { role: 'bot', text: 'Lỗi mạng', isError: true },
      { role: 'user', text: '   ' }
    ]
    expect(buildBotHistory(messages)).toEqual([
      { role: 'user', content: 'Phim Dune chiếu mấy giờ?' },
      { role: 'assistant', content: 'Dune chiếu lúc 20:00 [1].' }
    ])
  })

  it('caps the number of turns and their length', () => {
    const messages = Array.from({ length: 25 }, (_, i) => ({ role: 'user', text: `q${i}` }))
    messages.push({ role: 'bot', text: 'x'.repeat(1500) })
    const history = buildBotHistory(messages)
    expect(history).toHaveLength(20)
    expect(history[0].content).toBe('q6')
    expect(history[history.length - 1].content).toHaveLength(1000)
  })
})

describe('askCinemBot', () => {
  beforeEach(() => {
    apiClient.post.mockReset()
    apiClient.post.mockResolvedValue({ data: { data: { question: 'q', answer: 'a', sources: [] } } })
  })

  it('calls the customer API so the backend knows the logged-in account', async () => {
    await askCinemBot({ question: 'Phim nào hay?' })
    expect(apiClient.post.mock.calls[0][0]).toBe('/v1/bot/chat')
  })

  it('turns backend errors into readable messages', async () => {
    apiClient.post.mockRejectedValue({ response: { status: 429, data: { message: 'Bạn hỏi quá nhanh.' } } })
    await expect(askCinemBot({ question: 'Phim nào hay?' })).rejects.toThrow('Bạn hỏi quá nhanh.')
  })

  it('sends history only when there is some', async () => {
    await askCinemBot({ question: 'Còn thứ 7 thì sao?', history: [{ role: 'user', content: 'Phim Dune?' }] })
    expect(apiClient.post.mock.calls[0][1]).toEqual({
      question: 'Còn thứ 7 thì sao?',
      topK: 4,
      history: [{ role: 'user', content: 'Phim Dune?' }]
    })

    await askCinemBot({ question: 'Phim nào hay?' })
    expect(apiClient.post.mock.calls[1][1]).toEqual({ question: 'Phim nào hay?', topK: 4 })
  })
})
