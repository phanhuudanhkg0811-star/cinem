import { useState } from 'react'
import { ChevronDown, ChevronUp, FileText } from 'lucide-react'

function formatSimilarity(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) return null
  return `Độ tương đồng: ${Math.round(Math.max(0, Math.min(1, score)) * 100)}%`
}

function formatSourceKind(sourceType) {
  return typeof sourceType === 'string' && sourceType.startsWith('API_')
    ? 'Nguồn trực tiếp từ Backend'
    : null
}

export function BotSourcesAccordion({ sources }) {
  const [expanded, setExpanded] = useState(false)

  if (!Array.isArray(sources) || sources.length === 0) {
    return null
  }

  return (
    <div className="bot-sources">
      <button
        type="button"
        className="bot-sources__toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span className="bot-sources__toggle-label">
          <FileText size={13} aria-hidden="true" />
          <span>Nguồn trích dẫn ({sources.length})</span>
        </span>
        {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
      </button>

      {expanded && (
        <ul className="bot-sources__list">
          {sources.map((src, index) => {
            const key = src.chunk_id || `${src.citation || index}-${index}`
            const matchPct = formatSimilarity(src.score)
            const sourceKind = formatSourceKind(src.source_type)
            return (
              <li key={key} className="bot-sources__item">
                <div className="bot-sources__item-head">
                  <span className="bot-sources__citation">[{src.citation ?? index + 1}]</span>
                  <span className="bot-sources__origin">
                    {src.label || src.source || 'Dữ liệu phim Cinem'}
                  </span>
                  {(sourceKind || matchPct) && (
                    <span className="bot-sources__score">{sourceKind || matchPct}</span>
                  )}
                </div>
                {src.text && <p className="bot-sources__excerpt">{src.text}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
