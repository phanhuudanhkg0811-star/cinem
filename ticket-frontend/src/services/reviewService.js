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
      // An empty list from the backend is real data (e.g. after the last
      // review was deleted), so it must not be replaced with mock reviews.
      return (
        response.data?.data || {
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
    // No mock fallback here: a rejected review (profanity, length, gating)
    // must reach the form as an error instead of looking saved.
    const response = await apiClient.post(`/v1/movies/${movieId}/reviews`, {
      ratingStars: Number(ratingStars),
      reviewText: reviewText.trim()
    })
    return response.data?.data
  },

  /**
   * Delete a review (own review, or any review for admins).
   * The backend recomputes the movie's average rating and review count.
   * @param {number|string} movieId
   * @param {number|string} reviewId
   */
  async deleteReview(movieId, reviewId) {
    await apiClient.delete(`/v1/movies/${movieId}/reviews/${reviewId}`)
  },

  /**
   * Fetch AI-generated review summary (Pros/Cons/Consensus) for a movie (UC07).
   * @param {number|string} movieId
   * @param {{ refresh?: boolean }} options
   */
  async getAiReviewSummary(movieId, { refresh = false } = {}) {
    try {
      const response = await apiClient.get(`/v1/movies/${movieId}/reviews/ai-summary`, {
        params: refresh ? { refresh: true } : undefined
      })
      return response.data?.data || null
    } catch {
      return null
    }
  }
}

