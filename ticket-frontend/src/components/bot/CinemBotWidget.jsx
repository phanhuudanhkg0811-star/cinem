import { useEffect, useRef } from 'react'
import { ArrowUpRight, Bot, SendHorizontal, Sparkles, Trash2, X } from 'lucide-react'
import { BOT_QUICK_PROMPTS, useCinemBot } from '../../hooks/useCinemBot'
import { BotMessageBubble } from './BotMessageBubble'
import '../../styles/bot.css'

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

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [isOpen, messages, isLoading])

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 60)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage()
  }

  return (
    <div className="bot-root">
      {isOpen && (
        <section
          className="bot-panel"
          role="dialog"
          aria-label="Trợ lý AI CinemBot"
          aria-modal="false"
        >
          <header className="bot-panel__header">
            <div className="bot-panel__identity">
              <span className="bot-panel__logo" aria-hidden="true">
                <Bot size={18} />
              </span>
              <div className="bot-panel__titles">
                <h2 className="bot-panel__name">
                  CinemBot
                  <span className="bot-panel__badge">AI</span>
                </h2>
                <p className="bot-panel__subtitle">Gợi ý phim &amp; tổng hợp đánh giá khán giả</p>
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
                  <div className="bot-welcome__badge">
                    <Sparkles size={18} aria-hidden="true" />
                  </div>
                  <h3 className="bot-welcome__title">Xin chào! Mình là CinemBot</h3>
                  <p className="bot-welcome__desc">
                    Hỏi mình về thể loại, nội dung phim, điểm trung bình hoặc nhận xét của khán giả.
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
                {isLoading && (
                  <div className="bot-msg bot-msg--bot" aria-live="polite" aria-label="CinemBot đang trả lời">
                    <div className="bot-msg__avatar" aria-hidden="true">
                      <Bot size={15} />
                    </div>
                    <div className="bot-msg__bubble bot-msg__bubble--bot bot-typing">
                      <span className="bot-typing__dot" />
                      <span className="bot-typing__dot" />
                      <span className="bot-typing__dot" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          <footer className="bot-panel__footer">
            <form className="bot-form" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                className="bot-form__input"
                placeholder="Hỏi về phim hoặc review khán giả..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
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
              Thông tin được tổng hợp từ dữ liệu phim và đánh giá trên Cinem.
            </p>
          </footer>
        </section>
      )}

      <button
        type="button"
        className={`bot-launcher${isOpen ? ' is-open' : ''}`}
        onClick={toggleOpen}
        aria-expanded={isOpen}
        title={isOpen ? 'Thu gọn CinemBot' : 'Hỏi CinemBot AI'}
        aria-label={isOpen ? 'Thu gọn CinemBot' : 'Mở trợ lý AI CinemBot'}
      >
        {isOpen ? <X size={20} /> : <Bot size={24} />}
      </button>
    </div>
  )
}
