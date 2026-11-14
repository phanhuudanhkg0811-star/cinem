import { useCallback, useEffect, useRef, useState } from 'react'
import { askCinemBot } from '../services/botService'

const STORAGE_KEY = 'cinem_bot_messages_v1'
const MAX_STORED_MESSAGES = 40

export const BOT_QUICK_PROMPTS = [
  'Phim nào được khán giả khen diễn xuất?',
  'Có phim khoa học viễn tưởng nào hay không?',
  'Khán giả nhận xét gì về các phim đang chiếu?',
  'Phim nào có điểm đánh giá cao nhất?'
]

function loadInitialMessages() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function createMessageId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function useCinemBot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(loadInitialMessages)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const abortRef = useRef(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(messages.slice(-MAX_STORED_MESSAGES))
      )
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }, [messages])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const requestBotReply = useCallback(async (questionText, { appendUser = true } = {}) => {
    const trimmed = questionText.trim()
    if (!trimmed) return

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    if (appendUser) {
      const userMsg = {
        id: createMessageId('user'),
        role: 'user',
        text: trimmed,
        sources: [],
        isError: false,
        timestamp: Date.now()
      }
      setMessages((prev) => [...prev, userMsg])
      setInput('')
    }

    setIsLoading(true)

    try {
      const result = await askCinemBot({
        question: trimmed,
        topK: 4,
        signal: controller.signal
      })

      const botMsg = {
        id: createMessageId('bot'),
        role: 'bot',
        text: result.answer,
        sources: result.sources,
        question: result.question,
        isError: false,
        timestamp: Date.now()
      }
      setMessages((prev) => [...prev, botMsg])
    } catch (error) {
      if (error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
        return
      }

      const errorText =
        error?.message || 'CinemBot đang tạm bận hoặc chưa kết nối được máy chủ. Vui lòng thử lại.'

      const errorMsg = {
        id: createMessageId('err'),
        role: 'bot',
        text: errorText,
        sources: [],
        retryQuestion: trimmed,
        isError: true,
        timestamp: Date.now()
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setIsLoading(false)
      }
    }
  }, [])

  const sendMessage = useCallback(
    async (textOverride) => {
      if (isLoading) return
      const target = typeof textOverride === 'string' ? textOverride : input
      await requestBotReply(target, { appendUser: true })
    },
    [input, isLoading, requestBotReply]
  )

  const retryQuestion = useCallback(
    async (errorMessageId, questionText) => {
      if (isLoading || !questionText) return
      setMessages((prev) => prev.filter((item) => item.id !== errorMessageId))
      await requestBotReply(questionText, { appendUser: false })
    },
    [isLoading, requestBotReply]
  )

  const clearHistory = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsLoading(false)
    setMessages([])
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors.
    }
  }, [])

  const toggleOpen = useCallback(() => setIsOpen((prev) => !prev), [])
  const closeWidget = useCallback(() => setIsOpen(false), [])

  return {
    isOpen,
    messages,
    input,
    isLoading,
    setInput,
    toggleOpen,
    closeWidget,
    sendMessage,
    retryQuestion,
    clearHistory
  }
}
