import { useState, useCallback } from 'react'
import { reviewService } from '../../services/reviewService'
import { useQuery } from '../../hooks/useQuery'
import { MovieReviewForm } from './MovieReviewForm'
import { MovieReviewList } from './MovieReviewList'
import { AiReviewSummary } from './AiReviewSummary'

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

  const handleReviewSubmitted = async (payload) => {
    const saved = await reviewService.submitReview(movieId, payload)
    reloadReviews()
    reloadEligibility()
    setSummaryRefreshToken((prev) => prev + 1)
    setPage(1)
    if (saved?.ratingStars != null && onRatingUpdated) {
      onRatingUpdated(saved.ratingStars)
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
      />

      {/* Reviews List & Statistics */}
      <MovieReviewList
        summary={reviewsData?.summary}
        reviews={reviewsData?.reviews?.items}
        loading={loading}
        page={page}
        totalPages={reviewsData?.reviews?.totalPages || 1}
        onPageChange={setPage}
      />
    </section>
  )
}
