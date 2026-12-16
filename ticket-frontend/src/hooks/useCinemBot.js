import { useCallback, useEffect, useRef, useState } from 'react'
import { askCinemBot, clearBotHistory, fetchBotHistory } from '../services/botService'
import { useAuth } from './useAuth'

// Before v2 every visitor of a tab shared one transcript under this key.
const LEGACY_STORAGE_KEY = 'cinem_bot_messages_v1'
// v2 kept one transcript per account in sessionStorage; accounts now use the server.
const LEGACY_ACCOUNT_PREFIX = 'cinem_bot_messages_v2:user:'
const STORAGE_PREFIX = 'cinem_bot_messages_v2'
const MAX_STORED_MESSAGES = 40
// Earlier messages a guest sends with each question (backend accepts at most 20).
const MAX_HISTORY_TURNS = 20
const MAX_HISTORY_CHARS = 1000

/** Recent successful turns as { role, content }, oldest first. */
export function buildBotHistory(messages) {
  return messages
    .filter((item) => !item.isError && typeof item.text === 'string' && item.text.trim())
    .slice(-MAX_HISTORY_TURNS)
    .map((item) => ({
      role: item.role === 'user' ? 'user' : 'assistant',
      content: item.text.trim().slice(0, MAX_HISTORY_CHARS)
    }))
}

export const BOT_QUICK_PROMPTS = [
  'Phim nào được khán giả khen diễn xuất?',
  'Có phim khoa học viễn tưởng nào hay không?',
  'Khán giả nhận xét gì về các phim đang chiếu?',
  'Phim nào có điểm đánh giá cao nhất?'
]

/**
 * Whose transcript is shown: one per account, one for guests.
 * `null` while the session is still being restored, so a guest transcript is
 * never shown (or overwritten) for a moment before the account loads.
 */
export function botOwnerKey(user, authLoading) {
  if (authLoading) return null
  return user?.id != null ? `user:${user.id}` : 'guest'
}

const isAccount = (ownerKey) => Boolean(ownerKey?.startsWith('user:'))

/** Guests keep their transcript in this tab only. */
export function botStorageKey(ownerKey) {
  return `${STORAGE_PREFIX}:${ownerKey}`
}

function loadGuestMessages(ownerKey) {
  if (ownerKey !== 'guest') return []
  try {
    const raw = sessionStorage.getItem(botStorageKey(ownerKey))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Server history item -> widget message. */
export function fromServerMessage(item) {
  return {
    id: `srv-${item.id}`,
    role: item.role === 'user' ? 'user' : 'bot',
    text: item.content,
    sources: Array.isArray(item.sources) ? item.sources : [],
    isError: false,
    timestamp: item.createdAt ? Date.parse(item.createdAt) : Date.now()
  }
}

function initialChat(ownerKey) {
  return {
    ownerKey,
    messages: loadGuestMessages(ownerKey),
    // Accounts start empty until their stored conversation arrives.
    historyLoading: isAccount(ownerKey)
  }
}

function isCanceled(error) {
  return error?.name === 'AbortError' || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED'
}

function createMessageId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function useCinemBot() {
  const { user, isLoading: authLoading } = useAuth()
  const ownerKey = botOwnerKey(user, authLoading)

  const [isOpen, setIsOpen] = useState(false)
  // The transcript remembers which owner it belongs to.
  const [chat, setChat] = useState(() => initialChat(ownerKey))
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const abortRef = useRef(null)

  if (chat.ownerKey !== ownerKey) {
    // Account changed (login, logout, switch): show that account's own
    // transcript. Adjusting state during render avoids a frame with the
    // previous person's messages.
    setChat(initialChat(ownerKey))
    setInput('')
    setIsLoading(false)
  }

  const messages = chat.messages
  // Latest values for callbacks without re-creating them.
  const messagesRef = useRef(messages)
  const ownerKeyRef = useRef(ownerKey)
  const previousOwnerRef = useRef(ownerKey)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  const setMessages = useCallback((update) => {
    setChat((prev) => ({ ...prev, messages: update(prev.messages) }))
  }, [])

  useEffect(() => {
    ownerKeyRef.current = ownerKey
    const previous = previousOwnerRef.current
    previousOwnerRef.current = ownerKey
    if (previous === ownerKey) return
    // A reply still in flight belongs to the previous owner.
    abortRef.current?.abort()
    abortRef.current = null
  }, [ownerKey])

  // Accounts: load the stored conversation (same on every device and login).
  useEffect(() => {
    if (!isAccount(ownerKey)) return undefined
    const controller = new AbortController()
    fetchBotHistory({ signal: controller.signal })
      .then((items) => items.map(fromServerMessage))
      // The chat still works without its earlier messages.
      .catch((error) => (isCanceled(error) ? null : []))
      .then((loaded) => {
        if (loaded === null || controller.signal.aborted) return
        setChat((prev) => (prev.ownerKey === ownerKey
          ? { ...prev, messages: [...loaded, ...prev.messages], historyLoading: false }
          : prev))
      })
    return () => controller.abort()
  }, [ownerKey])

  useEffect(() => {
    try {
      sessionStorage.removeItem(LEGACY_STORAGE_KEY)
      // Account transcripts used to be copied into this tab; the server keeps them now.
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith(LEGACY_ACCOUNT_PREFIX))
        .forEach((key) => sessionStorage.removeItem(key))
    } catch {
      // Ignore storage errors.
    }
  }, [])

  useEffect(() => {
    if (chat.ownerKey !== 'guest') return
    try {
      sessionStorage.setItem(
        botStorageKey(chat.ownerKey),
        JSON.stringify(chat.messages.slice(-MAX_STORED_MESSAGES))
      )
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }, [chat])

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

    const requestOwner = ownerKeyRef.current
    if (!requestOwner) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    // Guests send their own recent turns; accounts use the stored conversation.
    let history = []
    if (!isAccount(requestOwner)) {
      // Snapshot before the new question is appended: history is the earlier turns only.
      history = buildBotHistory(messagesRef.current)
      const last = history[history.length - 1]
      if (!appendUser && last?.role === 'user' && last.content === trimmed) {
        // A retry re-sends a question already in the transcript.
        history = history.slice(0, -1)
      }
    }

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
        history,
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
      if (ownerKeyRef.current !== requestOwner) return
      setMessages((prev) => [...prev, botMsg])
    } catch (error) {
      if (isCanceled(error) || ownerKeyRef.current !== requestOwner) return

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
  }, [setMessages])

  // Sending waits for an account's stored conversation, so the reply lands after it.
  const busy = isLoading || chat.historyLoading

  const sendMessage = useCallback(
    async (textOverride) => {
      if (busy) return
      const target = typeof textOverride === 'string' ? textOverride : input
      await requestBotReply(target, { appendUser: true })
    },
    [busy, input, requestBotReply]
  )

  const retryQuestion = useCallback(
    async (errorMessageId, questionText) => {
      if (busy || !questionText) return
      setMessages((prev) => prev.filter((item) => item.id !== errorMessageId))
      await requestBotReply(questionText, { appendUser: false })
    },
    [busy, requestBotReply, setMessages]
  )

  const clearHistory = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsLoading(false)
    setMessages(() => [])
    const key = ownerKeyRef.current
    if (isAccount(key)) {
      // Best effort: the transcript is already cleared on screen.
      clearBotHistory().catch(() => {})
      return
    }
    if (!key) return
    try {
      sessionStorage.removeItem(botStorageKey(key))
    } catch {
      // Ignore storage errors.
    }
  }, [setMessages])

  const toggleOpen = useCallback(() => setIsOpen((prev) => !prev), [])
  const closeWidget = useCallback(() => setIsOpen(false), [])

  return {
    isOpen,
    messages,
    input,
    isLoading: busy,
    setInput,
    toggleOpen,
    closeWidget,
    sendMessage,
    retryQuestion,
    clearHistory
  }
}
