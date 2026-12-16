import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, Bot, Maximize2, Minimize2, SendHorizontal, Sparkles, Trash2, X } from 'lucide-react'
import { BOT_QUICK_PROMPTS, useCinemBot } from '../../hooks/useCinemBot'
import { BotMessageBubble } from './BotMessageBubble'
import { CinemBotLauncher } from './CinemBotLauncher'
import { CinemBotMascot } from './CinemBotMascot'
import { followUpPrompts, waitingText } from './botFormat'
import '../../styles/bot.css'

const INPUT_MAX_HEIGHT = 120

/** Waiting line that names what is being looked up, and admits a long wait. */
function BotTyping({ question }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const startedAt = Date.now()
    const timer = window.setInterval(() => setElapsed(Date.now() - startedAt), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="bot-msg bot-msg--bot" aria-live="polite">
      <div className="bot-msg__avatar" aria-hidden="true">
        <Bot size={15} />
      </div>
      <div className="bot-msg__bubble bot-msg__bubble--bot bot-typing">
        <span className="bot-typing__text">{waitingText(question, elapsed)}</span>
        <span className="bot-typing__dots" aria-hidden="true">
          <span className="bot-typing__dot" />
          <span className="bot-typing__dot" />
          <span className="bot-typing__dot" />
        </span>
      </div>
    </div>
  )
}

function lastUserText(messages) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'user') return messages[index].text
  }
  return ''
}

export function CinemBotWidget() {
  const {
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
  } = useCinemBot()

  const [isExpanded, setExpanded] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const lastQuestion = lastUserText(messages)
  const lastMessage = messages[messages.length - 1]
  const followUps = !isLoading && lastMessage?.role === 'bot'
    ? followUpPrompts(lastMessage, lastQuestion)
    : []

  useEffect(() => {
    if (!isOpen) return
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [isOpen, messages, isLoading])

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 60)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  // The box grows with its text, up to a few lines, then scrolls.
  useLayoutEffect(() => {
    const box = inputRef.current
    if (!box) return
    box.style.height = 'auto'
    box.style.height = `${Math.min(box.scrollHeight, INPUT_MAX_HEIGHT)}px`
  }, [input, isOpen, isExpanded])

  const submit = () => {
    if (!input.trim() || isLoading) return
    sendMessage()
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submit()
  }

  const handleKeyDown = (event) => {
    // Enter sends, Shift+Enter adds a line. Not while an IME (Telex, VNI) is composing.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  return (
    <div className="bot-root">
      {isOpen && (
        <section
          className={`bot-panel${isExpanded ? ' is-expanded' : ''}`}
          role="dialog"
          aria-label="Trợ lý AI CinemBot"
          aria-modal="false"
        >
          <header className="bot-panel__header">
            <div className="bot-panel__identity">
              <div className="bot-panel__avatar" aria-hidden="true">
                <CinemBotMascot />
              </div>
              <div className="bot-panel__titles">
                <h2 className="bot-panel__name">
                  CinemBot
                  <span className={`bot-status${isLoading ? ' is-busy' : ''}`}>
                    <span className="bot-status__dot" aria-hidden="true" />
                    {isLoading ? 'Đang trả lời' : 'Đang hoạt động'}
                  </span>
                </h2>
                <p className="bot-panel__subtitle">Trợ lý đặt vé • Lịch chiếu, giá vé, ghế trống</p>
              </div>
            </div>

            <div className="bot-panel__actions">
              {messages.length > 0 && (
                <button
                  type="button"
                  className="bot-icon-btn"
                  onClick={clearHistory}
                  title="Xóa cuộc trò chuyện"
                  aria-label="Xóa cuộc trò chuyện"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                type="button"
                className="bot-icon-btn bot-icon-btn--expand"
                onClick={() => setExpanded((value) => !value)}
                title={isExpanded ? 'Thu nhỏ' : 'Phóng to'}
                aria-label={isExpanded ? 'Thu nhỏ khung chat' : 'Phóng to khung chat'}
                aria-pressed={isExpanded}
              >
                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button
                type="button"
                className="bot-icon-btn"
                onClick={closeWidget}
                title="Đóng (Esc)"
                aria-label="Đóng CinemBot"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="bot-panel__body">
            {messages.length === 0 ? (
              <div className="bot-welcome">
                <div className="bot-welcome__hero">
                  <div className="bot-welcome__mascot" aria-hidden="true">
                    <CinemBotMascot />
                  </div>
                  <h3 className="bot-welcome__title">Xin chào! Mình là CinemBot</h3>
                  <p className="bot-welcome__desc">
                    Mình tra giúp bạn lịch chiếu, giá vé, ghế trống, chính sách của rạp và tổng hợp đánh giá khán giả.
                  </p>
                </div>
                <div className="bot-chips">
                  {BOT_QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="bot-chip"
                      onClick={() => sendMessage(prompt)}
                      disabled={isLoading}
                    >
                      <span>{prompt}</span>
                      <ArrowUpRight size={14} className="bot-chip__icon" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bot-messages">
                {messages.map((msg) => (
                  <BotMessageBubble
                    key={msg.id}
                    message={msg}
                    onRetry={retryQuestion}
                  />
                ))}
                {isLoading && <BotTyping question={lastQuestion} />}
                {followUps.length > 0 && (
                  <div className="bot-followups" aria-label="Gợi ý câu hỏi tiếp theo">
                    <Sparkles size={13} className="bot-followups__icon" aria-hidden="true" />
                    {followUps.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="bot-followup"
                        onClick={() => sendMessage(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <div className="bot-panel__footer">
            <form className="bot-form" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                rows={1}
                className="bot-form__input"
                placeholder="Hỏi lịch chiếu, giá vé, ghế trống..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={500}
                aria-label="Nhập câu hỏi cho CinemBot"
              />
              <button
                type="submit"
                className="bot-form__send"
                disabled={!input.trim() || isLoading}
                aria-label="Gửi câu hỏi"
              >
                <SendHorizontal size={16} />
              </button>
            </form>
            <p className="bot-panel__disclaimer">
              Enter để gửi, Shift+Enter để xuống dòng • Dữ liệu từ lịch chiếu, bảng giá và đánh giá trên Cinem
            </p>
          </div>
        </section>
      )}

      <CinemBotLauncher isOpen={isOpen} onToggle={toggleOpen} />
    </div>
  )
}
