import apiClient from './apiClient';
import { generateSeatMap } from '../mock/seatGenerator';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export const bookingService = {
  // Lấy sơ đồ ghế theo suất chiếu
  async getSeatMap(showtimeId) {
    if (USE_MOCK) {
      return Promise.resolve(generateSeatMap(showtimeId));
    }
    const response = await apiClient.get(`/showtimes/${showtimeId}/seats`);
    return response.data;
  },

  // Giữ ghế tạm thời (Redis Lock TTL 5 phút)
  async holdSeats(showtimeId, seatIds) {
    if (USE_MOCK) {
      return Promise.resolve({
        success: true,
        ttlSeconds: 300,
        message: 'Ghế đã được giữ chỗ tạm thời trong 5 phút',
      });
    }
    const response = await apiClient.post(`/bookings/hold`, {
      showtimeId,
      seatIds,
    });
    return response.data;
  },

  // Tạo đơn đặt vé hoàn tất
  async createBooking(bookingPayload) {
    if (USE_MOCK) {
      const bookingCode = 'CNM-' + Math.floor(100000 + Math.random() * 900000);
      return Promise.resolve({
        success: true,
        bookingCode,
        createdAt: new Date().toISOString(),
        paymentStatus: 'PAID',
        qrData: `CINEM:${bookingCode}:${bookingPayload.showtimeId}`,
      });
    }
    const response = await apiClient.post(`/bookings`, bookingPayload);
    return response.data;
  },
};

export default bookingService;
