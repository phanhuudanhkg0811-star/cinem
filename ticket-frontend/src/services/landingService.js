import { apiClient } from '../api/client'
import { httpClient } from '../api/httpClient'

function extractData(res) {
  if (res == null) return res
  if (Array.isArray(res)) return res
  return res.data?.data ?? res.data ?? res
}

export const landingService = {
  /**
   * Public: Fetch active hero slides for the homepage carousel
   */
  async getHeroSlides() {
    try {
      const response = await apiClient.get('/v1/landing/hero-slides')
      if (response.data?.data) {
        return response.data.data
      }
    } catch {
      // Fallback to null so caller can use fallback slides
    }
    return null
  },

  /**
   * Admin: Fetch all hero slides (active & inactive)
   */
  async getAllHeroSlides() {
    const response = await httpClient.get('/v1/admin/landing/slides')
    const list = extractData(response)
    return Array.isArray(list) ? list : []
  },

  /**
   * Admin: Create a new hero slide
   */
  async createHeroSlide(data) {
    const response = await httpClient.post('/v1/admin/landing/slides', data)
    return extractData(response)
  },

  /**
   * Admin: Update an existing hero slide
   */
  async updateHeroSlide(id, data) {
    const response = await httpClient.put(`/v1/admin/landing/slides/${id}`, data)
    return extractData(response)
  },

  /**
   * Admin: Reorder hero slides
   * @param {Array<{id: number, displayOrder: number}>} items
   */
  async reorderHeroSlides(items) {
    const response = await httpClient.patch('/v1/admin/landing/slides/reorder', { items })
    return extractData(response)
  },

  /**
   * Admin: Toggle hero slide active status
   */
  async toggleHeroSlide(id) {
    const response = await httpClient.patch(`/v1/admin/landing/slides/${id}/toggle-active`)
    return extractData(response)
  },

  /**
   * Admin: Delete a hero slide
   */
  async deleteHeroSlide(id) {
    const response = await httpClient.delete(`/v1/admin/landing/slides/${id}`)
    return extractData(response)
  }
}
