import apiClient from './apiClient';
import { generateSeatMap } from '../mock/seatGenerator';

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

// Mẫu vé mặc định nếu LocalStorage chưa có dữ liệu đặt vé
const DEFAULT_SAMPLE_TICKETS = [
  {
    bookingCode: 'CNM-849201',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    paymentStatus: 'PAID',
    movie: {
      id: 'm-1',
      title: 'Dune: Hành Tinh Cát - Phần 2',
      posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
      duration: '166 phút',
      ageRating: 'T16',
    },
    showtime: {
      id: 'st-1',
      cinemaName: 'CINEM Landmark 81 IMAX',
      roomName: 'Phòng IMAX Laser 01',
      date: 'Hôm nay (T7, 17/10)',
      time: '20:30',
      format: 'IMAX Laser 2D',
    },
    seats: [
      { id: 'seat-D4', label: 'D4', type: 'vip' },
      { id: 'seat-D5', label: 'D5', type: 'vip' },
    ],
    combos: [
      {
        id: 'fnb-2',
        name: 'Combo Couple (Best Seller)',
        price: 115000,
        quantity: 1,
      },
    ],
    seatTotal: 260000,
    fnbTotal: 115000,
    grandTotal: 375000,
    qrData: 'CINEM:CNM-849201:st-1',
    isUpcoming: true,
  },
  {
    bookingCode: 'CNM-391824',
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    paymentStatus: 'PAID',
    movie: {
      id: 'm-2',
      title: 'Oppenheimer',
      posterUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=600&auto=format&fit=crop',
      duration: '180 phút',
      ageRating: 'T18',
    },
    showtime: {
      id: 'st-past-1',
      cinemaName: 'CINEM Hùng Vương Plaza',
      roomName: 'Phòng Chiếu 03',
      date: '10/10/2026',
      time: '18:00',
      format: '2D Phụ Đề',
    },
    seats: [
      { id: 'seat-F7', label: 'F7', type: 'standard' },
      { id: 'seat-F8', label: 'F8', type: 'standard' },
    ],
    combos: [
      {
        id: 'fnb-1',
        name: 'Combo Solo',
        price: 85000,
        quantity: 2,
      },
    ],
    seatTotal: 190000,
    fnbTotal: 170000,
    grandTotal: 360000,
    qrData: 'CINEM:CNM-391824:st-past-1',
    isUpcoming: false,
  },
];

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

  // Lấy danh sách vé của khách hàng (Ví vé điện tử E-Ticket)
  async getMyTickets() {
    if (USE_MOCK) {
      try {
        const stored = localStorage.getItem('cinem_saved_tickets');
        if (stored) {
          const userTickets = JSON.parse(stored).map((t) => ({
            ...t,
            isUpcoming: true, // Vé vừa đặt luôn là vé sắp chiếu
          }));
          // Kết hợp vé user vừa đặt + vé mẫu đã xem trong lịch sử
          const pastSamples = DEFAULT_SAMPLE_TICKETS.filter((t) => !t.isUpcoming);
          return Promise.resolve([...userTickets, ...pastSamples]);
        }
      } catch (e) {
        console.warn('Lỗi đọc vé từ localStorage', e);
      }
      return Promise.resolve(DEFAULT_SAMPLE_TICKETS);
    }
    const response = await apiClient.get(`/bookings/my-tickets`);
    return response.data;
  },
};

export default bookingService;
