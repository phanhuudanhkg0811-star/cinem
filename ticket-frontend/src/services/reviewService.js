import { apiClient } from '../api/client'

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
    const response = await apiClient.get(`/v1/movies/${movieId}/reviews`, {
      params: { page, limit }
    })
    return response.data?.data
  },

  /**
   * Check if the currently logged-in user is eligible to review this movie.
   * @param {number|string} movieId
   */
  async checkEligibility(movieId) {
    const response = await apiClient.get(`/v1/movies/${movieId}/reviews/eligibility`)
    return response.data?.data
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
  }
}

