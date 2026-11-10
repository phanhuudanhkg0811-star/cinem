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
    try {
      const url = clientToken
        ? `/v1/showtimes/${showtimeId}/seats?clientToken=${encodeURIComponent(clientToken)}`
        : `/v1/showtimes/${showtimeId}/seats`
      const response = await apiClient.get(url)
      if (response.data && response.data.data) {
        return response.data.data
      }
      return response.data
    } catch (err) {
      console.warn('Backend seat map unavailable, using offline fallback schema:', err.message)
      return getFallbackSeatMap(showtimeId)
    }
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

/**
 * Generates an offline fallback seat matrix matching the DB demo seed schema
 * (Phòng Chiếu 01 IMAX: rows A, B = STANDARD, C = VIP, D = SWEETBOX).
 */
function getFallbackSeatMap(showtimeId) {
  const rows = ['A', 'B', 'C', 'D']
  const seats = []
  let idCounter = 1

  rows.forEach((r) => {
    for (let c = 1; c <= 10; c++) {
      const code = `${r}${c.toString().padStart(2, '0')}`
      let type = 'STANDARD'
      let price = 120000

      if (r === 'C') {
        type = 'VIP'
        price = 140000
      } else if (r === 'D') {
        type = 'SWEETBOX'
        price = 155000
      }

      // Simulate a few booked seats for demo realism
      const isBooked = (r === 'B' && (c === 4 || c === 5)) || (r === 'C' && (c === 6 || c === 7))

      seats.push({
        id: idCounter++,
        seatRow: r,
        seatColumn: c,
        seatCode: code,
        seatType: type,
        price,
        status: isBooked ? 'BOOKED' : 'AVAILABLE'
      })
    }
  })

  return {
    showtimeId: Number(showtimeId) || 1,
    movieId: 1,
    movieTitle: 'Dune: Hành Tinh Cát - Phần Hai',
    moviePoster: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800',
    ageRating: 'T16',
    durationMinutes: 166,
    roomId: 1,
    roomName: 'Phòng Chiếu 01 (IMAX Laser)',
    roomType: 'ROOM_IMAX',
    basePrice: 120000,
    startTime: new Date().toISOString(),
    endTime: new Date(Date.now() + 166 * 60000).toISOString(),
    totalSeats: 40,
    availableSeats: 36,
    bookedSeats: 4,
    seats
  }
}
