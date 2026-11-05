import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'

const STAR_LABELS = {
  1: '1 sao - Rất tệ',
  2: '2 sao - Tệ',
  3: '3 sao - Bình thường',
  4: '4 sao - Rất hay',
  5: '5 sao - Tuyệt phẩm!'
}

export function MovieReviewForm({
  user,
  eligibility,
  onReviewSubmitted
}) {
  const [rating, setRating] = useState(() => eligibility?.existingReview?.ratingStars || 5)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState(() => eligibility?.existingReview?.reviewText || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!user) {
    return (
      <div className="review-gating-card not-logged-in">
        <div className="gating-icon-wrap">
          <Icon name="user" className="gating-icon" />
        </div>
        <div className="gating-content">
          <h4>Bạn đã xem bộ phim này tại Cinem?</h4>
          <p>Hãy đăng nhập tài khoản đã mua vé để viết đánh giá và nhận huy hiệu xác thực tại rạp.</p>
        </div>
        <Link to="/login" className="btn btn-gold btn-sm">
          Đăng nhập để đánh giá
        </Link>
      </div>
    )
  }

  if (eligibility && !eligibility.canReview) {
    return (
      <div className="review-gating-card locked">
        <div className="gating-icon-wrap locked">
          <span className="lock-symbol">🔒</span>
        </div>
        <div className="gating-content">
          <h4>Đánh Giá Dành Riêng Cho Khán Giả Tại Rạp</h4>
          <p>{eligibility.reasonMessage || 'Chỉ những khách hàng đã mua vé và hoàn tất soát vé xem phim tại rạp mới có quyền gửi đánh giá. Quy tắc này giúp chống tình trạng review rác và seeding ảo.'}</p>
        </div>
      </div>
    )
  }

  const activeStar = hoverRating || rating

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!rating || rating < 1 || rating > 5) {
      setErrorMsg('Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao).')
      return
    }

    if (!comment || comment.trim().length < 10) {
      setErrorMsg('Nội dung đánh giá phải có tối thiểu 10 ký tự để chia sẻ cảm nhận hữu ích.')
      return
    }

    if (comment.trim().length > 1000) {
      setErrorMsg('Nội dung đánh giá không vượt quá 1000 ký tự.')
      return
    }

    setIsSubmitting(true)
    try {
      await onReviewSubmitted({
        ratingStars: rating,
        reviewText: comment.trim()
      })
      setSuccessMsg(
        eligibility?.alreadyReviewed
          ? 'Cập nhật đánh giá thành công! Cảm ơn bạn.'
          : 'Gửi đánh giá thành công! Đánh giá của bạn đã được gắn huy hiệu Khán giả tại rạp.'
      )
    } catch (err) {
      const serverMsg =
        err.response?.data?.message || err.message || 'Không thể gửi đánh giá. Vui lòng thử lại.'
      setErrorMsg(serverMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="review-form-card" onSubmit={handleSubmit}>
      <div className="review-form-header">
        <div className="reviewer-badge-info">
          <span className="verified-viewer-badge">
            <Icon name="check" className="verified-badge-icon" />
            Khán giả đã xem tại rạp
          </span>
          <span className="reviewer-name">Đánh giá dưới tên: <strong>{user.fullName || user.email}</strong></span>
        </div>
        {eligibility?.alreadyReviewed && (
          <span className="badge-edit-mode">Chế độ chỉnh sửa đánh giá</span>
        )}
      </div>

      {errorMsg && (
        <div className="review-alert error" role="alert">
          <span className="alert-icon">⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="review-alert success" role="status">
          <span className="alert-icon">✅</span>
          <span>{successMsg}</span>
        </div>
      )}

      <div className="form-group star-picker-group">
        <label className="form-label">Điểm số bạn dành cho phim:</label>
        <div className="star-picker" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className={`star-btn ${star <= activeStar ? 'active' : ''}`}
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              aria-label={`${star} sao`}
            >
              <Icon name="star" className="star-icon" />
            </button>
          ))}
          <span className="star-hint-label">{STAR_LABELS[activeStar]}</span>
        </div>
      </div>

      <div className="form-group">
        <div className="label-with-counter">
          <label className="form-label" htmlFor="reviewComment">
            Cảm nghĩ chân thực của bạn:
          </label>
          <span className={`char-counter ${comment.length > 950 ? 'near-limit' : ''}`}>
            {comment.length}/1000 ký tự (tối thiểu 10)
          </span>
        </div>
        <textarea
          id="reviewComment"
          className="review-textarea"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Chia sẻ cảm xúc của bạn về nội dung, diễn xuất, âm thanh, hình ảnh hoặc điều bạn tâm đắc nhất ở bộ phim..."
          disabled={isSubmitting}
        />
      </div>

      <div className="review-form-actions">
        <button
          type="submit"
          className="btn btn-gold review-submit-btn"
          disabled={isSubmitting || comment.trim().length < 10}
        >
          {isSubmitting ? (
            <>
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
              <span>Đang gửi đánh giá...</span>
            </>
          ) : eligibility?.alreadyReviewed ? (
            'Lưu thay đổi đánh giá'
          ) : (
            'Đăng đánh giá xác thực'
          )}
        </button>
      </div>
    </form>
  )
}
