import { useState, useCallback, useEffect } from 'react'
import { reviewService } from '../../services/reviewService'
import { useQuery } from '../../hooks/useQuery'
import { MovieReviewForm } from './MovieReviewForm'
import { MovieReviewList } from './MovieReviewList'
import { AiReviewSummary } from './AiReviewSummary'
import { ConfirmDialog } from '../admin/ConfirmDialog'

export function MovieReviewsSection({ movieId, user, onRatingUpdated }) {
  const [page, setPage] = useState(1)
  const [summaryRefreshToken, setSummaryRefreshToken] = useState(0)

  const reviewsFetcher = useCallback(
    () => reviewService.getMovieReviews(movieId, { page, limit: 10 }),
    [movieId, page]
  )
  const { data: reviewsData, loading, reload: reloadReviews } = useQuery(reviewsFetcher, {
    enabled: Boolean(movieId)
  })

  const eligibilityFetcher = useCallback(
    () => reviewService.checkEligibility(movieId),
    [movieId]
  )
  const { data: eligibility, reload: reloadEligibility } = useQuery(eligibilityFetcher, {
    enabled: Boolean(movieId)
  })

  const [pendingDelete, setPendingDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteNotice, setDeleteNotice] = useState('')

  // The backend recomputes the average after every create, edit or delete:
  // pass the fresh average up so the movie header stays in sync.
  const averageRating = reviewsData?.summary?.averageRating
  useEffect(() => {
    if (averageRating != null && onRatingUpdated) {
      onRatingUpdated(Number(averageRating))
    }
  }, [averageRating, onRatingUpdated])

  const refreshAfterChange = () => {
    reloadReviews()
    reloadEligibility()
    setSummaryRefreshToken((prev) => prev + 1)
    setPage(1)
  }

  const handleReviewSubmitted = async (payload) => {
    await reviewService.submitReview(movieId, payload)
    setDeleteNotice('')
    refreshAfterChange()
  }

  const requestDelete = (review) => {
    setDeleteError('')
    setDeleteNotice('')
    setPendingDelete(review)
  }

  const cancelDelete = useCallback(() => {
    if (!isDeleting) setPendingDelete(null)
  }, [isDeleting])

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setIsDeleting(true)
    setDeleteError('')
    try {
      await reviewService.deleteReview(movieId, pendingDelete.id)
      setPendingDelete(null)
      setDeleteNotice('Đã xoá đánh giá. Điểm trung bình và số lượt đánh giá đã được cập nhật.')
      refreshAfterChange()
    } catch (err) {
      setPendingDelete(null)
      setDeleteError(err.response?.data?.message || 'Không thể xoá đánh giá. Vui lòng thử lại.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <section className="detail-reviews-section" aria-labelledby="reviewsSectionTitle">
      <div className="reviews-section-header">
        <div>
          <h2 id="reviewsSectionTitle" className="detail-h2">
            Đánh Giá & Nhận Xét
          </h2>
          <p className="detail-subhead">
            Đánh giá bảo chứng dành riêng cho khán giả đã mua vé và xem phim thực tế tại rạp Cinem.
          </p>
        </div>
      </div>

      {/* AI Review Summary (UC07) */}
      <AiReviewSummary movieId={movieId} refreshToken={summaryRefreshToken} />

      {/* Review Form with dynamic key so it resets when eligibility / user changes */}
      <MovieReviewForm
        key={`${movieId}-${user?.id ?? 'guest'}-${eligibility?.existingReview?.id ?? 'none'}`}
        user={user}
        eligibility={eligibility}
        onReviewSubmitted={handleReviewSubmitted}
        onDeleteRequested={requestDelete}
      />

      {deleteError && (
        <div className="review-alert error" role="alert">
          <span>{deleteError}</span>
        </div>
      )}

      {deleteNotice && (
        <div className="review-alert success" role="status">
          <span>{deleteNotice}</span>
        </div>
      )}

      {/* Reviews List & Statistics */}
      <MovieReviewList
        summary={reviewsData?.summary}
        reviews={reviewsData?.reviews?.items}
        loading={loading}
        page={page}
        totalPages={reviewsData?.reviews?.totalPages || 1}
        onPageChange={setPage}
        currentUser={user}
        onDeleteRequested={requestDelete}
      />

      {pendingDelete && (
        <ConfirmDialog
          title="Xoá đánh giá?"
          message="Đánh giá sẽ bị xoá vĩnh viễn, điểm trung bình và số lượt đánh giá của phim sẽ được tính lại."
          confirmLabel="Xoá đánh giá"
          tone="danger"
          busy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}
    </section>
  )
}
