import { apiClient } from '../api/client'

/**
 * Service to interact with the backend ticketing and distributed seat selection APIs.
 */
export const ticketingService = {
  /**
   * Fetch the physical seat map and real-time seat availability for a showtime.
   * If clientToken is provided, seats held by this client will have status 'SELECTED'.
   * @param {number|string} showtimeId
   * @param {string|null} clientToken
   * @returns {Promise<Object>}
   */
  async getShowtimeSeatMap(showtimeId, clientToken = null) {
    const url = clientToken
      ? '/v1/showtimes/' + showtimeId + '/seats?clientToken=' + encodeURIComponent(clientToken)
      : '/v1/showtimes/' + showtimeId + '/seats'
    const response = await apiClient.get(url)
    const seatMap = response.data?.data ?? response.data
    if (!seatMap || !Array.isArray(seatMap.seats)) {
      throw new Error('Không nhận được sơ đồ ghế hợp lệ.')
    }
    return seatMap
  },

  /**
   * Khóa giữ ghế trong 5 phút trên Redis để chống xung đột đặt trùng chỗ.
   * @param {number|string} showtimeId
   * @param {Array<number>} seatIds
   * @param {string} clientToken
   * @returns {Promise<Object>} { showtimeId, clientToken, lockedSeatIds, expiresAt, remainingSeconds }
   */
  async lockSeats(showtimeId, seatIds, clientToken) {
    const response = await apiClient.post(`/v1/showtimes/${showtimeId}/seats/lock`, {
      seatIds,
      clientToken
    })
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  },

  /**
   * Giải phóng ghế đang giữ trên Redis khi người dùng bỏ chọn hoặc hủy phiên.
   * @param {number|string} showtimeId
   * @param {Array<number>|null} seatIds (nếu null/rỗng, giải phóng toàn bộ ghế của clientToken)
   * @param {string} clientToken
   * @returns {Promise<Object>}
   */
  async unlockSeats(showtimeId, seatIds, clientToken) {
    const response = await apiClient.delete(`/v1/showtimes/${showtimeId}/seats/lock`, {
      data: {
        seatIds,
        clientToken
      }
    })
    return response.data
  },

  /**
   * Tự động tìm và phân bổ cụm ghế liền kề tối ưu cho nhóm khách (UC08)
   * @param {number|string} showtimeId
   * @param {Object} options { groupSize, preferredSeatType, clientToken, autoLock }
   * @returns {Promise<Object>} { showtimeId, groupSize, allocatedSeats, totalSubtotal, lockExpiresAt, remainingSeconds, message }
   */
  async autoAllocateSeats(showtimeId, { groupSize, preferredSeatType = 'ANY', clientToken, autoLock = true } = {}) {
    const response = await apiClient.post(`/v1/showtimes/${showtimeId}/seats/auto-allocate`, {
      groupSize,
      preferredSeatType,
      clientToken,
      autoLock
    })
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  },

  /**
   * Tạo đơn đặt vé và lưu vào Database, tự động chuyển trạng thái ghế sang BOOKED
   * và giải phóng các khóa ghế trên Redis.
   * @param {Object} payload { showtimeId, seatIds, clientToken, paymentMethod, guestName, guestEmail, guestPhone, fnbItems }
   * @returns {Promise<Object>}
   */
  async createBooking(payload) {
    const response = await apiClient.post('/v1/bookings', payload)
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  },

  /**
   * Lấy chi tiết đơn đặt vé theo mã đơn hàng
   * @param {string} orderCode
   * @returns {Promise<Object>}
   */
  async getBookingByCode(orderCode) {
    const response = await apiClient.get(`/v1/bookings/${encodeURIComponent(orderCode)}`)
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  }
}
