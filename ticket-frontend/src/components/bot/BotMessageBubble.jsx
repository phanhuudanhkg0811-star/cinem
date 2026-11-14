import { AlertCircle, Bot, RotateCcw } from 'lucide-react'
import { BotSourcesAccordion } from './BotSourcesAccordion'

export function BotMessageBubble({ message, onRetry }) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="bot-msg bot-msg--user">
        <div className="bot-msg__bubble bot-msg__bubble--user">
          <p className="bot-msg__text">{message.text}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`bot-msg bot-msg--bot${message.isError ? ' is-error' : ''}`}>
      <div className="bot-msg__avatar" aria-hidden="true">
        {message.isError ? <AlertCircle size={15} /> : <Bot size={15} />}
      </div>
      <div className="bot-msg__content">
        <div className={`bot-msg__bubble bot-msg__bubble--bot${message.isError ? ' is-error' : ''}`}>
          <p className="bot-msg__text">{message.text}</p>
          {message.isError && message.retryQuestion && (
            <button
              type="button"
              className="bot-msg__retry"
              onClick={() => onRetry?.(message.id, message.retryQuestion)}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          )}
        </div>
        {!message.isError && <BotSourcesAccordion sources={message.sources} />}
      </div>
    </div>
  )
}
