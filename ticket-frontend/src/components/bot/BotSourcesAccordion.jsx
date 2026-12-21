import { useEffect, useRef } from 'react'
import {
  Armchair,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Database,
  MessageSquareQuote,
  ShieldCheck,
  Ticket
} from 'lucide-react'
import { SOURCE_KINDS, sourceKind } from './botFormat'

const KIND_ICONS = {
  showtimes: CalendarClock,
  price: Ticket,
  seats: Armchair,
  review: MessageSquareQuote,
  movie: Clapperboard,
  policy: ShieldCheck,
  other: Database
}

/**
 * The sources behind an answer, labelled by kind ("Lịch chiếu", "Bảng giá"...).
 * Open state is owned by the message so a [1] in the answer can open it.
 */
export function BotSourcesAccordion({ sources, expanded, onToggle, activeCitation }) {
  const listRef = useRef(null)

  useEffect(() => {
    if (!expanded || activeCitation == null) return
    const item = listRef.current?.querySelector(`[data-citation="${activeCitation}"]`)
    item?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [expanded, activeCitation])

  if (!Array.isArray(sources) || sources.length === 0) {
    return null
  }

  const kinds = [...new Set(sources.map(sourceKind))]

  return (
    <div className="bot-sources">
      <button
        type="button"
        className="bot-sources__toggle"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <span className="bot-sources__toggle-label">
          <span>Nguồn</span>
          <span className="bot-sources__kinds">{kinds.map((kind) => SOURCE_KINDS[kind]).join(' · ')}</span>
        </span>
        {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
      </button>

      {expanded && (
        <ul className="bot-sources__list" ref={listRef}>
          {sources.map((src, index) => {
            const citation = src.citation ?? index + 1
            const kind = sourceKind(src)
            const Icon = KIND_ICONS[kind]
            return (
              <li
                key={src.chunk_id || `${citation}-${index}`}
                data-citation={citation}
                className={`bot-sources__item${activeCitation === citation ? ' is-active' : ''}`}
              >
                <div className="bot-sources__item-head">
                  <span className="bot-sources__citation">{citation}</span>
                  <span className={`bot-sources__kind bot-sources__kind--${kind}`}>
                    <Icon size={11} aria-hidden="true" />
                    {SOURCE_KINDS[kind]}
                  </span>
                </div>
                {src.label && <p className="bot-sources__origin">{src.label}</p>}
                {src.text && <p className="bot-sources__excerpt">{src.text}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
