import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ current: { user: null, isLoading: false } }))
const bot = vi.hoisted(() => ({
  askCinemBot: vi.fn(),
  fetchBotHistory: vi.fn(),
  clearBotHistory: vi.fn()
}))

vi.mock('../hooks/useAuth', () => ({ useAuth: () => auth.current }))
vi.mock('../services/botService', () => bot)

import { botStorageKey, useCinemBot } from '../hooks/useCinemBot'

const alice = { id: 1, email: 'a@test.vn' }
const bob = { id: 2, email: 'b@test.vn' }

const stored = (id, role, content) => ({ id, role, content, sources: [], createdAt: '2026-12-15T10:00:00Z' })
const reply = (answer) => ({ question: 'q', answer, sources: [] })
const texts = (result) => result.current.messages.map((m) => m.text)

describe('useCinemBot history', () => {
  beforeEach(() => {
    sessionStorage.clear()
    Object.values(bot).forEach((fn) => fn.mockReset())
    bot.fetchBotHistory.mockResolvedValue([])
    bot.clearBotHistory.mockResolvedValue()
    auth.current = { user: alice, isLoading: false }
  })

  it('loads an account conversation from the server', async () => {
    bot.fetchBotHistory.mockResolvedValue([
      stored(1, 'user', 'Phim Rosetta mấy sao?'),
      stored(2, 'assistant', 'Rosetta được 4.6/5 [1].')
    ])
    const { result } = renderHook(() => useCinemBot())
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.messages.map((m) => m.role)).toEqual(['user', 'bot'])
    expect(texts(result)).toEqual(['Phim Rosetta mấy sao?', 'Rosetta được 4.6/5 [1].'])
  })

  it('does not send client history for accounts and never stores it in the tab', async () => {
    bot.askCinemBot.mockResolvedValue(reply('ok'))
    const { result } = renderHook(() => useCinemBot())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(() => result.current.sendMessage('Câu 1'))
    await act(() => result.current.sendMessage('Câu 2'))
    expect(bot.askCinemBot.mock.calls[1][0].history).toEqual([])
    expect(Object.keys(sessionStorage).filter((k) => k.includes('user:'))).toEqual([])
  })

  it('switches to each account conversation and keeps them apart', async () => {
    bot.fetchBotHistory.mockResolvedValueOnce([stored(1, 'user', 'Của Alice')])
    const { result, rerender } = renderHook(() => useCinemBot())
    await waitFor(() => expect(texts(result)).toEqual(['Của Alice']))

    bot.fetchBotHistory.mockResolvedValueOnce([stored(9, 'user', 'Của Bob')])
    auth.current = { user: bob, isLoading: false }
    rerender()
    expect(result.current.messages).toEqual([])
    await waitFor(() => expect(texts(result)).toEqual(['Của Bob']))
  })

  it('guests keep a tab-only transcript and send it as context', async () => {
    auth.current = { user: null, isLoading: false }
    bot.askCinemBot.mockResolvedValue(reply('Trả lời'))
    const { result } = renderHook(() => useCinemBot())
    expect(bot.fetchBotHistory).not.toHaveBeenCalled()
    await act(() => result.current.sendMessage('Câu 1'))
    await act(() => result.current.sendMessage('Câu 2'))
    expect(bot.askCinemBot.mock.calls[1][0].history).toEqual([
      { role: 'user', content: 'Câu 1' },
      { role: 'assistant', content: 'Trả lời' }
    ])
    expect(sessionStorage.getItem(botStorageKey('guest'))).toContain('Câu 1')
  })

  it('logging out hides the account conversation', async () => {
    bot.fetchBotHistory.mockResolvedValue([stored(1, 'user', 'Riêng tư')])
    const { result, rerender } = renderHook(() => useCinemBot())
    await waitFor(() => expect(texts(result)).toEqual(['Riêng tư']))
    auth.current = { user: null, isLoading: false }
    rerender()
    expect(result.current.messages).toEqual([])
  })

  it('clear history deletes it on the server for accounts', async () => {
    bot.fetchBotHistory.mockResolvedValue([stored(1, 'user', 'x')])
    const { result } = renderHook(() => useCinemBot())
    await waitFor(() => expect(texts(result)).toEqual(['x']))
    act(() => result.current.clearHistory())
    expect(result.current.messages).toEqual([])
    expect(bot.clearBotHistory).toHaveBeenCalledTimes(1)
  })

  it('drops a reply that arrives after the account changed', async () => {
    let resolve
    bot.askCinemBot.mockImplementation(() => new Promise((r) => { resolve = r }))
    const { result, rerender } = renderHook(() => useCinemBot())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let pending
    act(() => { pending = result.current.sendMessage('Câu của Alice') })

    auth.current = { user: bob, isLoading: false }
    rerender()
    await act(async () => {
      resolve(reply('Trả lời cho Alice'))
      await pending
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.messages).toEqual([])
  })

  it('shows nothing while the session is restored and removes old tab copies', async () => {
    sessionStorage.setItem('cinem_bot_messages_v1', '[]')
    sessionStorage.setItem('cinem_bot_messages_v2:user:1', '[{"text":"cũ"}]')
    auth.current = { user: null, isLoading: true }
    const { result } = renderHook(() => useCinemBot())
    expect(result.current.messages).toEqual([])
    expect(sessionStorage.getItem('cinem_bot_messages_v1')).toBeNull()
    expect(sessionStorage.getItem('cinem_bot_messages_v2:user:1')).toBeNull()
  })
})
