import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { reviewService } from '../../services/reviewService'

function getSentimentMeta(score) {
  if (score >= 0.75) {
    return { label: 'Tích cực', tone: 'positive' }
  }
  if (score >= 0.5) {
    return { label: 'Khá ổn', tone: 'neutral' }
  }
  return { label: 'Trái chiều', tone: 'mixed' }
}

export function AiReviewSummary({ movieId, refreshToken = 0 }) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!movieId) return undefined
    let active = true

    reviewService
      .getAiReviewSummary(movieId, { refresh: refreshToken > 0 })
      .then((data) => {
        if (active) setSummary(data)
      })
      .finally(() => {
        if (active) {
          setLoading(false)
          setRefreshing(false)
        }
      })

    return () => {
      active = false
    }
  }, [movieId, refreshToken])

  const handleManualRefresh = async () => {
    if (!movieId || refreshing) return
    setRefreshing(true)
    try {
      const data = await reviewService.getAiReviewSummary(movieId, { refresh: true })
      setSummary(data)
    } finally {
      setRefreshing(false)
    }
  }

  if (loading) {
    return (
      <div className="ai-review-summary is-loading" aria-busy="true">
        <div className="ai-review-summary__skeleton-line is-short" />
        <div className="ai-review-summary__skeleton-line" />
        <div className="ai-review-summary__skeleton-line is-medium" />
      </div>
    )
  }

  if (!summary || (!summary.totalAnalyzedReviews && !summary.consensus)) {
    return null
  }

  const hasProsOrCons =
    (summary.pros && summary.pros.length > 0) ||
    (summary.cons && summary.cons.length > 0)
  const sentimentPct = Math.round((summary.sentimentScore || 0) * 100)
  const sentimentMeta = getSentimentMeta(summary.sentimentScore || 0)

  return (
    <section className="ai-review-summary" aria-label="Tổng hợp đánh giá khán giả">
      <div className="ai-review-summary__header">
        <div className="ai-review-summary__title-group">
          <h3 className="ai-review-summary__title">Tổng hợp nhận xét khán giả</h3>
          {summary.totalAnalyzedReviews > 0 && (
            <span className={`ai-review-summary__sentiment is-${sentimentMeta.tone}`}>
              {sentimentMeta.label} • {sentimentPct}%
            </span>
          )}
        </div>

        <div className="ai-review-summary__meta">
          {summary.totalAnalyzedReviews > 0 && (
            <span className="ai-review-summary__count">
              Từ {summary.totalAnalyzedReviews} đánh giá
            </span>
          )}
          <button
            type="button"
            className="ai-review-summary__refresh"
            onClick={handleManualRefresh}
            disabled={refreshing}
            title="Cập nhật lại bản tóm tắt"
            aria-label="Cập nhật lại bản tóm tắt"
          >
            <RefreshCw size={14} className={refreshing ? 'is-spinning' : ''} />
          </button>
        </div>
      </div>

      <p className="ai-review-summary__consensus">{summary.consensus}</p>

      {hasProsOrCons && (
        <div className="ai-review-summary__grid">
          <div className="ai-review-summary__col">
            <h4 className="ai-review-summary__col-title is-pros">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Điểm được khen</span>
            </h4>
            {summary.pros?.length > 0 ? (
              <ul className="ai-review-summary__list">
                {summary.pros.map((item, idx) => (
                  <li key={`pro-${idx}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="ai-review-summary__empty">Chưa có điểm nổi bật rõ rệt.</p>
            )}
          </div>

          <div className="ai-review-summary__col">
            <h4 className="ai-review-summary__col-title is-cons">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>Điểm cần lưu ý</span>
            </h4>
            {summary.cons?.length > 0 ? (
              <ul className="ai-review-summary__list">
                {summary.cons.map((item, idx) => (
                  <li key={`con-${idx}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="ai-review-summary__empty">Hầu như không ghi nhận phản hồi tiêu cực.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
