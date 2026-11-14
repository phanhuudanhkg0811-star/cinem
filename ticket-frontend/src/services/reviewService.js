import { apiClient } from '../api/client'

const EMPTY_REVIEWS_RESPONSE = {
  summary: { averageRating: 0, totalReviews: 0, starDistribution: {} },
  reviews: { items: [], totalPages: 1 }
}

/**
 * Service to interact with Movie Reviews API (UC09 & UC07)
 */
export const reviewService = {
  /**
   * Fetch paginated reviews and summary for a movie.
   * @param {number|string} movieId
   * @param {{ page?: number, limit?: number }} params
   */
  async getMovieReviews(movieId, { page = 1, limit = 10 } = {}) {
    try {
      const response = await apiClient.get(`/v1/movies/${movieId}/reviews`, {
        params: { page, limit }
      })
      return response.data?.data || EMPTY_REVIEWS_RESPONSE
    } catch {
      return EMPTY_REVIEWS_RESPONSE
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
      return {
        eligible: false,
        existingReview: null,
        message: ''
      }
    }
  },

  /**
   * Submit or update a review for a movie.
   * @param {number|string} movieId
   * @param {{ ratingStars: number, reviewText: string }} data
   */
  async submitReview(movieId, { ratingStars, reviewText }) {
    const response = await apiClient.post(`/v1/movies/${movieId}/reviews`, {
      ratingStars: Number(ratingStars),
      reviewText: reviewText.trim()
    })
    return response.data?.data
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
