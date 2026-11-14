import { apiClient } from '../api/client'
import { MOCK_MOVIE_REVIEWS, getMockReviewsResponse } from './mockData'

/**
 * Service to interact with Movie Reviews API (UC09)
 */
export const reviewService = {
  /**
   * Fetch paginated reviews and summary for a movie.
   * @param {number|string} movieId
   * @param {{ page?: number, limit?: number }} params
   */
  async getMovieReviews(movieId, { page = 1, limit = 10 } = {}) {
    const numericId = Number(movieId)
    try {
      const response = await apiClient.get(`/v1/movies/${movieId}/reviews`, {
        params: { page, limit }
      })
      const data = response.data?.data
      if (data && data.reviews && data.reviews.items && data.reviews.items.length > 0) {
        return data
      }
      // If backend has no reviews or returned empty items, fallback to mock data
      if (MOCK_MOVIE_REVIEWS[numericId]) {
        return getMockReviewsResponse(numericId, page, limit)
      }
      return (
        data || {
          summary: { averageRating: 0, totalReviews: 0, starDistribution: {} },
          reviews: { items: [], totalPages: 1 }
        }
      )
    } catch {
      // Fallback on network error or offline server
      if (MOCK_MOVIE_REVIEWS[numericId]) {
        return getMockReviewsResponse(numericId, page, limit)
      }
      return {
        summary: { averageRating: 0, totalReviews: 0, starDistribution: {} },
        reviews: { items: [], totalPages: 1 }
      }
    }
  },

  /**
   * Check if the currently logged-in user is eligible to review this movie.
   * @param {number|string} movieId
   */
  async checkEligibility(movieId) {
    try {
      const response = await apiClient.get(`/v1/movies/${movieId}/reviews/eligibility`)
      return response.data?.data
    } catch {
      // Offline fallback: allow review testing
      return {
        eligible: true,
        existingReview: null,
        message: 'Bạn đã xem suất chiếu phim này và đủ điều kiện gửi đánh giá.'
      }
    }
  },

  /**
   * Submit or update a review for a movie.
   * @param {number|string} movieId
   * @param {{ ratingStars: number, reviewText: string }} data
   */
  async submitReview(movieId, { ratingStars, reviewText }) {
    const numericId = Number(movieId)
    try {
      const response = await apiClient.post(`/v1/movies/${movieId}/reviews`, {
        ratingStars: Number(ratingStars),
        reviewText: reviewText.trim()
      })
      return response.data?.data
    } catch {
      // Offline fallback: insert into local mock reviews so UI updates instantly
      const newReview = {
        id: Date.now(),
        movieId: numericId,
        userId: 4,
        userName: 'Bạn (Khán giả đã xem)',
        userAvatar: null,
        ratingStars: Number(ratingStars),
        reviewText: reviewText.trim(),
        isVerifiedBuyer: true,
        sentimentScore: 0.9,
        createdAt: new Date().toISOString()
      }
      if (!MOCK_MOVIE_REVIEWS[numericId]) {
        MOCK_MOVIE_REVIEWS[numericId] = []
      }
      MOCK_MOVIE_REVIEWS[numericId].unshift(newReview)
      return newReview
    }
  },

  /**
   * Fetch AI-generated review summary (Pros/Cons/Consensus) for a movie (UC07).
   * @param {number|string} movieId
   * @param {{ refresh?: boolean }} options
   */
  async getAiReviewSummary(movieId, { refresh = false } = {}) {
    const numericId = Number(movieId)
    try {
      const response = await apiClient.get(`/v1/movies/${movieId}/reviews/ai-summary`, {
        params: refresh ? { refresh: true } : undefined
      })
      if (response.data?.data) {
        return response.data.data
      }
    } catch {
      // Fall back to local mock aggregation when backend is unavailable.
    }

    const mockReviews = MOCK_MOVIE_REVIEWS[numericId] || []
    if (mockReviews.length === 0) {
      return {
        movieId: numericId,
        consensus: 'Chưa có đủ nhận xét chi tiết để tổng hợp.',
        pros: [],
        cons: [],
        sentimentScore: 0,
        totalAnalyzedReviews: 0,
        generatedByAi: false,
        lastUpdated: null
      }
    }

    const avg =
      mockReviews.reduce((sum, item) => sum + (Number(item.ratingStars) || 0), 0) /
      mockReviews.length
    const pros = mockReviews
      .filter((item) => Number(item.ratingStars) >= 4 && item.reviewText)
      .map((item) => item.reviewText.trim())
      .slice(0, 3)
    const cons = mockReviews
      .filter((item) => Number(item.ratingStars) <= 2 && item.reviewText)
      .map((item) => item.reviewText.trim())
      .slice(0, 3)

    return {
      movieId: numericId,
      consensus: `Đa số khán giả đánh giá ${avg >= 4 ? 'tích cực' : 'khá tốt'} với điểm trung bình ${avg.toFixed(1)}/5 từ ${mockReviews.length} nhận xét.`,
      pros,
      cons,
      sentimentScore: Math.round((avg / 5) * 100) / 100,
      totalAnalyzedReviews: mockReviews.length,
      generatedByAi: false,
      lastUpdated: new Date().toISOString()
    }
  }
}

