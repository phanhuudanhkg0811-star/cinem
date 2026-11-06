import { apiClient } from '../api/client'

/**
 * Service for E-tickets and Booking History (UC05)
 */
export const ticketService = {
  /**
   * Fetch booking orders history of the authenticated user
   * @param {{ page?: number, limit?: number, status?: string }} params
   * @returns {Promise<{ items: Array, page: number, limit: number, totalItems: number, totalPages: number }>}
   */
  async getMyOrders({ page = 1, limit = 10, status = '' } = {}) {
    const params = { page, limit }
    if (status && status !== 'ALL') {
      params.status = status
    }
    const response = await apiClient.get('/v1/bookings/my-orders', { params })
    return response.data?.data
  },

  /**
   * Get detailed ticket information for viewing or stub rendering
   * @param {string} ticketUuid
   * @returns {Promise<Object>}
   */
  async getTicketDetail(ticketUuid) {
    const response = await apiClient.get(`/v1/tickets/${ticketUuid}`)
    return response.data?.data
  },

  /**
   * Lookup booking order by orderCode (for guest lookup)
   * @param {string} orderCode
   * @returns {Promise<Object>}
   */
  async getOrderByCode(orderCode) {
    const response = await apiClient.get(`/v1/bookings/${orderCode}`)
    return response.data?.data
  }
}
