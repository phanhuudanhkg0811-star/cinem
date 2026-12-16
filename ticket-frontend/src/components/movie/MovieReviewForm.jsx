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

const MIN_REVIEW_LENGTH = 10
const MAX_REVIEW_LENGTH = 1000

/** Prefer the field-level validation messages the backend returns in `data`. */
function getSubmitErrorMessage(err) {
  const body = err?.response?.data
  const fieldErrors = body?.data && typeof body.data === 'object' ? Object.values(body.data) : []
  const fieldMessages = fieldErrors.filter((msg) => typeof msg === 'string' && msg.trim())
  if (fieldMessages.length > 0) {
    return fieldMessages.join(' ')
  }
  if (body?.message) {
    return body.message
  }
  if (!err?.response) {
    return 'Không kết nối được máy chủ. Đánh giá chưa được gửi, vui lòng thử lại.'
  }
  return 'Không thể gửi đánh giá. Vui lòng thử lại.'
}

export function MovieReviewForm({
  user,
  eligibility,
  onReviewSubmitted,
  onDeleteRequested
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
  // The backend validates the trimmed text, so count the same way here.
  const trimmedLength = comment.trim().length
  const tooShort = trimmedLength > 0 && trimmedLength < MIN_REVIEW_LENGTH
  const tooLong = trimmedLength > MAX_REVIEW_LENGTH

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!rating || rating < 1 || rating > 5) {
      setErrorMsg('Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao).')
      return
    }

    if (trimmedLength < MIN_REVIEW_LENGTH) {
      setErrorMsg(
        `Nội dung đánh giá quá ngắn (${trimmedLength}/${MIN_REVIEW_LENGTH} ký tự). ` +
          'Vui lòng viết thêm để chia sẻ cảm nhận hữu ích.'
      )
      return
    }

    if (tooLong) {
      setErrorMsg(`Nội dung đánh giá không vượt quá ${MAX_REVIEW_LENGTH} ký tự.`)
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
      setErrorMsg(getSubmitErrorMessage(err))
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
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="review-alert success" role="status">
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
          <span
            className={`char-counter ${trimmedLength > MAX_REVIEW_LENGTH - 50 || tooShort ? 'near-limit' : ''}`}
          >
            {trimmedLength}/{MAX_REVIEW_LENGTH} ký tự (tối thiểu {MIN_REVIEW_LENGTH})
          </span>
        </div>
        <textarea
          id="reviewComment"
          className="review-textarea"
          rows={4}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value)
            if (errorMsg) setErrorMsg('')
          }}
          placeholder="Chia sẻ cảm xúc của bạn về nội dung, diễn xuất, âm thanh, hình ảnh hoặc điều bạn tâm đắc nhất ở bộ phim..."
          disabled={isSubmitting}
          aria-invalid={tooShort || tooLong}
          aria-describedby={tooShort || tooLong ? 'reviewCommentHint' : undefined}
        />
        {(tooShort || tooLong) && (
          <p id="reviewCommentHint" className="char-counter near-limit">
            {tooShort
              ? `Cần thêm ${MIN_REVIEW_LENGTH - trimmedLength} ký tự nữa để gửi đánh giá.`
              : `Đã vượt quá ${trimmedLength - MAX_REVIEW_LENGTH} ký tự cho phép.`}
          </p>
        )}
      </div>

      <div className="review-form-actions">
        {eligibility?.existingReview && onDeleteRequested && (
          <button
            type="button"
            className="btn btn-ghost review-delete-btn"
            onClick={() => onDeleteRequested(eligibility.existingReview)}
            disabled={isSubmitting}
          >
            Xoá đánh giá
          </button>
        )}
        <button
          type="submit"
          className="btn btn-gold review-submit-btn"
          disabled={isSubmitting}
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
