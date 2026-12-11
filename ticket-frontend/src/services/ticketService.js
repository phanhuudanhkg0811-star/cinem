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
   * Lookup booking order by orderCode (passes email/phone for backend ownership verification)
   * @param {string} orderCode
   * @param {string} [email]
   * @param {string} [phone]
   * @returns {Promise<Object>}
   */
  async getOrderByCode(orderCode, email, phone) {
    const params = {}
    if (email && email.trim()) params.email = email.trim()
    if (phone && phone.trim()) params.phone = phone.trim()
    const config = Object.keys(params).length > 0 ? { params } : undefined
    const response = await apiClient.get(`/v1/bookings/${orderCode}`, config)
    return response.data?.data
  },

  /**
   * Staff gate check-in from a scanned QR payload (UC15).
   * Denied admissions still resolve: check `result.admitted` / `result.outcome`.
   * @param {string} qrPayload
   * @param {string} [gateId]
   */
  async checkin(qrPayload, gateId) {
    const response = await apiClient.post('/v1/tickets/checkin', {
      qrPayload,
      gateId: gateId || null
    })
    return response.data?.data
  },

  /**
   * Staff gate check-in by typing the ticket code (fallback for unreadable QR).
   * @param {string} ticketCode
   * @param {string} [gateId]
   */
  async manualCheckin(ticketCode, gateId) {
    const response = await apiClient.post('/v1/tickets/manual-checkin', {
      ticketCode,
      gateId: gateId || null
    })
    return response.data?.data
  }
}
