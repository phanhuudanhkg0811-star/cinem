import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { FnbSelectionPage } from '../pages/customer/FnbSelectionPage'
import PaymentCallbackPage from '../pages/customer/PaymentCallbackPage'
import { fnbService } from '../services/fnbService'
import { ticketingService } from '../services/ticketingService'
import { paymentService } from '../services/paymentService'
import { useAuth } from '../hooks/useAuth'

vi.mock('../services/fnbService', () => ({
  fnbService: {
    getItems: vi.fn(),
    getCoupons: vi.fn(),
    validateCoupon: vi.fn(),
  },
}))

vi.mock('../services/ticketingService', () => ({
  ticketingService: {
    getShowtimeSeatMap: vi.fn(),
    createBooking: vi.fn(),
    getBookingByCode: vi.fn(),
  },
}))

vi.mock('../services/paymentService', () => ({
  paymentService: {
    verifyCallback: vi.fn(),
  },
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

const sampleSeatMap = {
  showtimeId: 101,
  movieTitle: 'Interstellar',
  roomName: 'Phòng 01',
  startTime: '2026-11-16T20:00:00',
  seats: [],
}

const sampleSelectedSeats = [
  { id: 11, seatCode: 'E5', seatType: 'VIP', price: 90000 },
]

describe('UC04 & UC19 - FnbSelectionPage Checkout Coupon & PaymentCallbackPage UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockReturnValue({
      user: {
        id: 7,
        fullName: 'Nguyen Van A',
        phoneNumber: '0909123456',
        email: 'a@cinem.vn',
      },
    })
    fnbService.getItems.mockResolvedValue([])
    fnbService.getCoupons.mockResolvedValue([])
  })

  it('shows empty seat guard when navigating to FnbSelectionPage without selected seats', async () => {
    ticketingService.getShowtimeSeatMap.mockResolvedValue(sampleSeatMap)

    render(
      <MemoryRouter initialEntries={['/booking/101/fnb']}>
        <Routes>
          <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Bạn chưa chọn ghế xem phim')).toBeInTheDocument()
  })

  it('lets a direct visitor retry showtime loading without presenting fabricated order data', async () => {
    ticketingService.getShowtimeSeatMap
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce(sampleSeatMap)
    render(
      <MemoryRouter initialEntries={['/booking/101/fnb']}>
        <Routes><Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} /></Routes>
      </MemoryRouter>
    )
    expect(await screen.findByText('Không tải được thông tin suất chiếu')).toBeInTheDocument()
    expect(screen.getByText('Bạn chưa chọn ghế xem phim')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tiếp tục thanh toán/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByRole('heading', { name: 'Interstellar' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Không tải được thông tin suất chiếu')).not.toBeInTheDocument())
  })

  it('applies valid voucher in checkout modal and displays inline error on invalid coupon', async () => {
    fnbService.validateCoupon
      .mockResolvedValueOnce({
        code: 'CINEM20',
        discountAmount: 20000,
        description: 'Giảm 20.000đ cho thành viên',
      })
      .mockRejectedValueOnce({
        response: { data: { message: 'Mã giảm giá đã hết lượt sử dụng.' } },
      })

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/booking/101/fnb',
            state: {
              seatMap: sampleSeatMap,
              selectedSeats: sampleSelectedSeats,
              totalSeatAmount: 90000,
              lockExpiresAt: Date.now() + 300000,
            },
          },
        ]}
      >
        <Routes>
          <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục thanh toán vé/ }))

    const voucherInput = await screen.findByPlaceholderText(
      'Nhập mã voucher (VD: CINEM20, VIPMEMBER...)'
    )
    fireEvent.change(voucherInput, { target: { value: 'cinem20' } })
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))

    await waitFor(() => {
      expect(fnbService.validateCoupon).toHaveBeenCalledWith('CINEM20', 90000, 'WEB_BOOKING')
    })
    expect(await screen.findByText('ĐÃ ÁP DỤNG')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Gỡ mã' }))
    const retryInput = await screen.findByPlaceholderText(
      'Nhập mã voucher (VD: CINEM20, VIPMEMBER...)'
    )
    fireEvent.change(retryInput, { target: { value: 'EXPIRED99' } })
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))

    expect(await screen.findByText('Mã giảm giá đã hết lượt sử dụng.')).toBeInTheDocument()
  })

  it('requires login in checkout modal before guests can apply vouchers', async () => {
    useAuth.mockReturnValue({ user: null })

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/booking/101/fnb',
            state: {
              seatMap: sampleSeatMap,
              selectedSeats: sampleSelectedSeats,
              totalSeatAmount: 90000,
              lockExpiresAt: Date.now() + 300000,
            },
          },
        ]}
      >
        <Routes>
          <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('button', { name: /Tiếp tục thanh toán vé/ }))

    expect(await screen.findByText(/đăng nhập tài khoản thành viên/i)).toBeInTheDocument()
    expect(
      screen.queryByPlaceholderText('Nhập mã voucher (VD: CINEM20, VIPMEMBER...)')
    ).not.toBeInTheDocument()
    expect(fnbService.validateCoupon).not.toHaveBeenCalled()
  })

  it('renders failed cancellation state when payment callback has mockSuccess=false', async () => {
    render(
      <MemoryRouter
        initialEntries={['/payment/callback?mockSuccess=false&orderCode=ORD-2026-01']}
      >
        <Routes>
          <Route path="/payment/callback" element={<PaymentCallbackPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Giao dịch không thành công')).toBeInTheDocument()
    expect(
      screen.getByText(/Khách hàng đã hủy giao dịch trên cổng thanh toán \(Simulate 24\)\./)
    ).toBeInTheDocument()
  })

  it('verifies VNPAY callback parameters and renders PAID receipt card on success', async () => {
    paymentService.verifyCallback.mockResolvedValueOnce({
      success: true,
      orderCode: 'ORD-VNPAY-888',
      amount: 180000,
      paymentChannel: 'VNPAY Sandbox',
      transactionId: 'VNP14009911',
      booking: {
        orderCode: 'ORD-VNPAY-888',
        totalAmount: 180000,
        movieTitle: 'Interstellar',
        roomName: 'Phòng IMAX 01',
        showtimeStart: '2026-11-16T20:00:00',
        tickets: [{ seatCode: 'E5' }],
      },
    })

    render(
      <MemoryRouter
        initialEntries={['/payment/callback?vnp_ResponseCode=00&vnp_TxnRef=ORD-VNPAY-888']}
      >
        <Routes>
          <Route path="/payment/callback" element={<PaymentCallbackPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(await screen.findByText('Thanh toán thành công!')).toBeInTheDocument()
    expect(screen.getByText('ORD-VNPAY-888')).toBeInTheDocument()
    expect(screen.getByText('ĐÃ THANH TOÁN (PAID)')).toBeInTheDocument()
    expect(paymentService.verifyCallback).toHaveBeenCalledTimes(1)
  })
})
