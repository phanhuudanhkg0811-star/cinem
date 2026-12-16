import { useEffect, useId, useState } from 'react'
import { X } from 'lucide-react'
import { CinemBotMascot } from './CinemBotMascot'

const GREETINGS = [
  'Hello! Bạn cần tui giúp gì không?',
  'Hôm nay chiếu gì? Hỏi tui lịch chiếu nè!',
  'Muốn biết giá vé hay ghế trống? Hỏi tui!',
  'Muốn coi review trước khi chọn phim?',
  'Có phim nào bạn đang phân vân không?'
]
const INTRO_GREETING_COUNT = 3

export function CinemBotLauncher({ isOpen, onToggle }) {
  const greetingId = useId()
  const [greetingIndex, setGreetingIndex] = useState(0)
  const [isGreetingVisible, setGreetingVisible] = useState(false)
  const isSpeaking = !isOpen && isGreetingVisible

  useEffect(() => {
    if (isOpen || (!isGreetingVisible && greetingIndex >= INTRO_GREETING_COUNT)) return

    const pause = greetingIndex === 0 ? 900 : 2300
    const timer = window.setTimeout(() => {
      setGreetingVisible(!isGreetingVisible)
      if (isGreetingVisible) setGreetingIndex(greetingIndex + 1)
    }, isGreetingVisible ? 2700 : pause)
    return () => window.clearTimeout(timer)
  }, [greetingIndex, isGreetingVisible, isOpen])

  const handleToggle = () => {
    if (!isOpen) {
      const nextGreeting = isGreetingVisible ? greetingIndex + 1 : greetingIndex
      setGreetingVisible(false)
      setGreetingIndex(Math.max(INTRO_GREETING_COUNT, nextGreeting))
    }
    onToggle()
  }

  return (
    <button
      type="button"
      className={`bot-launcher${isOpen ? ' is-open' : ''}${isSpeaking ? ' is-speaking' : ''}`}
      onClick={handleToggle}
      onPointerEnter={(event) => {
        if (!isOpen && event.pointerType === 'mouse') setGreetingVisible(true)
      }}
      onFocus={(event) => {
        if (!isOpen && event.currentTarget.matches(':focus-visible')) setGreetingVisible(true)
      }}
      aria-expanded={isOpen}
      aria-label={isOpen ? 'Thu gọn CinemBot' : 'Mở trợ lý AI CinemBot'}
      aria-describedby={isSpeaking ? greetingId : undefined}
    >
      {isOpen ? <X size={20} aria-hidden="true" /> : <CinemBotMascot />}
      {isSpeaking && (
        <span id={greetingId} className="bot-launcher__greeting">
          {GREETINGS[greetingIndex % GREETINGS.length]}
        </span>
      )}
    </button>
  )
}
