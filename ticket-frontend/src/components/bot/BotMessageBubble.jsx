import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bot, Check, Copy, RotateCcw } from 'lucide-react'
import { BotMarkdown } from './BotMarkdown'
import { BotSourcesAccordion } from './BotSourcesAccordion'
import { formatMessageTime, toPlainText } from './botFormat'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(timer)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(toPlainText(text))
      setCopied(true)
    } catch {
      // Clipboard can be blocked (http, permissions); nothing else to do.
    }
  }

  return (
    <button
      type="button"
      className={`bot-msg__tool${copied ? ' is-done' : ''}`}
      onClick={handleCopy}
      title={copied ? 'Đã sao chép' : 'Sao chép câu trả lời'}
      aria-label={copied ? 'Đã sao chép' : 'Sao chép câu trả lời'}
    >
      {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
    </button>
  )
}

export function BotMessageBubble({ message, onRetry }) {
  const isUser = message.role === 'user'
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [activeCitation, setActiveCitation] = useState(null)
  const time = formatMessageTime(message.timestamp)

  const citations = useMemo(
    () => new Set((message.sources ?? []).map((src, index) => src.citation ?? index + 1)),
    [message.sources]
  )

  if (isUser) {
    return (
      <div className="bot-msg bot-msg--user">
        <div className="bot-msg__stack">
          <div className="bot-msg__bubble bot-msg__bubble--user">
            <p className="bot-msg__text">{message.text}</p>
          </div>
          {time && <span className="bot-msg__meta">{time}</span>}
        </div>
      </div>
    )
  }

  const openCitation = (number) => {
    setSourcesOpen(true)
    setActiveCitation(number)
  }

  return (
    <div className={`bot-msg bot-msg--bot${message.isError ? ' is-error' : ''}`}>
      <div className="bot-msg__avatar" aria-hidden="true">
        {message.isError ? <AlertCircle size={15} /> : <Bot size={15} />}
      </div>
      <div className="bot-msg__content">
        <div className={`bot-msg__bubble bot-msg__bubble--bot${message.isError ? ' is-error' : ''}`}>
          {message.isError ? (
            <p className="bot-msg__text">{message.text}</p>
          ) : (
            <BotMarkdown text={message.text} citations={citations} onCite={openCitation} />
          )}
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
        {!message.isError && (
          <BotSourcesAccordion
            sources={message.sources}
            expanded={sourcesOpen}
            onToggle={() => setSourcesOpen((open) => !open)}
            activeCitation={activeCitation}
          />
        )}
        <div className="bot-msg__meta bot-msg__meta--bot">
          {time && <span>{time}</span>}
          {!message.isError && message.text && <CopyButton text={message.text} />}
        </div>
      </div>
    </div>
  )
}
