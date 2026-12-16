import { Icon } from '../common/Icons'

function formatRelativeTime(dateString) {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    const now = new Date()
    const diffSec = Math.floor((now - date) / 1000)

    if (diffSec < 60) return 'Vừa xong'
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`
    if (diffSec < 2592000) return `${Math.floor(diffSec / 86400)} ngày trước`

    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  } catch {
    return dateString
  }
}

function StarRating({ stars }) {
  return (
    <div className="review-stars-display" aria-label={`${stars} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Icon
          key={s}
          name="star"
          className={`star-icon-sm ${s <= stars ? 'filled' : 'empty'}`}
        />
      ))}
    </div>
  )
}

function ReviewItem({ review, canDelete, onDeleteRequested }) {
  const initial = (review.userName || 'K').charAt(0).toUpperCase()

  return (
    <article className="review-item-card">
      <div className="review-item-header">
        <div className="reviewer-meta">
          {review.userAvatar ? (
            <img src={review.userAvatar} alt="" className="reviewer-avatar" />
          ) : (
            <div className="reviewer-avatar placeholder">{initial}</div>
          )}
          <div className="reviewer-details">
            <div className="reviewer-name-row">
              <strong className="reviewer-name">{review.userName || 'Khán giả Cinem'}</strong>
              {review.isVerifiedBuyer && (
                <span className="verified-viewer-badge" title="Đã được Cinem xác thực qua vé xem phim CHECKED_IN">
                  <Icon name="check" className="verified-badge-icon" />
                  Khán giả đã xem tại rạp
                </span>
              )}
            </div>
            <time className="review-time" dateTime={review.createdAt}>
              {formatRelativeTime(review.createdAt)}
            </time>
          </div>
        </div>

        <div className="review-item-actions">
          <StarRating stars={review.ratingStars} />
          {canDelete && (
            <button
              type="button"
              className="btn btn-ghost btn-sm review-delete-btn"
              onClick={() => onDeleteRequested(review)}
              aria-label="Xoá đánh giá này"
            >
              Xoá
            </button>
          )}
        </div>
      </div>

      <p className="review-item-text">{review.reviewText}</p>
    </article>
  )
}

export function MovieReviewList({
  summary,
  reviews,
  loading,
  page,
  totalPages,
  onPageChange,
  currentUser,
  onDeleteRequested
}) {
  // Authors can delete their own review; admins can moderate any review.
  const canDeleteReview = (review) =>
    Boolean(
      onDeleteRequested &&
        currentUser &&
        (currentUser.role === 'ROLE_ADMIN' ||
          (currentUser.id != null && String(currentUser.id) === String(review.userId)))
    )

  const total = summary?.totalReviews || 0
  const avg = summary?.averageRating != null ? Number(summary.averageRating).toFixed(1) : null
  const distribution = summary?.starDistribution || {}

  return (
    <div className="movie-reviews-wrapper">
      {/* 1. Header & Statistical Breakdown */}
      <div className="review-summary-panel">
        <div className="summary-left">
          <div className="score-big">{avg || '0.0'}</div>
          <div className="score-stars">
            <StarRating stars={Math.round(Number(avg) || 0)} />
          </div>
          <p className="score-caption">
            <strong>{total}</strong> lượt đánh giá từ người xem thực tế
          </p>
        </div>

        <div className="summary-bars">
          {[5, 4, 3, 2, 1].map((s) => {
            const count = distribution[s] || 0
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <div key={s} className="star-bar-row">
                <span className="bar-label">{s} sao</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="bar-count">{count}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. Review List */}
      <div className="reviews-feed">
        {loading ? (
          <div className="reviews-loading-state" aria-busy="true">
            <div className="spinner-border text-gold" role="status" />
            <p>Đang tải danh sách đánh giá...</p>
          </div>
        ) : !reviews || reviews.length === 0 ? (
          <div className="empty-reviews-state">
            <span className="empty-icon">💬</span>
            <h4>Chưa có đánh giá nào</h4>
            <p>Hãy là một trong những khán giả đầu tiên trải nghiệm tại rạp và để lại cảm nhận của bạn!</p>
          </div>
        ) : (
          reviews.map((rev) => (
            <ReviewItem
              key={rev.id}
              review={rev}
              canDelete={canDeleteReview(rev)}
              onDeleteRequested={onDeleteRequested}
            />
          ))
        )}
      </div>

      {/* 3. Pagination Controls */}
      {totalPages > 1 && (
        <div className="reviews-pagination">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
          >
            ← Trang trước
          </button>
          <span className="page-indicator">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
          >
            Trang sau →
          </button>
        </div>
      )}
    </div>
  )
}

