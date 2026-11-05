import { apiClient } from '../api/client'

/**
 * Service to interact with the backend ticketing and seat selection APIs.
 */
export const ticketingService = {
  /**
   * Fetch the physical seat map and real-time seat availability for a showtime.
   * @param {number|string} showtimeId
   * @returns {Promise<Object>}
   */
  async getShowtimeSeatMap(showtimeId) {
    try {
      const response = await apiClient.get(`/v1/showtimes/${showtimeId}/seats`)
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
   * Tạo đơn đặt vé và lưu vào Database, tự động chuyển trạng thái ghế sang BOOKED.
   * @param {Object} payload { showtimeId, seatIds, paymentMethod, guestName, guestEmail, guestPhone, fnbItems }
   * @returns {Promise<Object>}
   */
  async createBooking(payload) {
    const response = await apiClient.post('/v1/bookings', payload)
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
