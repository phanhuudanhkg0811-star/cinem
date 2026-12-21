import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SeatSelectionPage } from '../pages/customer/SeatSelectionPage'
import { ticketingService } from '../services/ticketingService'

vi.mock('../services/ticketingService', () => ({
  ticketingService: {
    getShowtimeSeatMap: vi.fn(),
    lockSeats: vi.fn(),
    unlockSeats: vi.fn(),
    autoAllocateSeats: vi.fn(),
  },
}))

vi.mock('../utils/sessionToken', () => ({
  getClientToken: () => 'client-token-test-01',
}))

const buildSeatMap = (seats) => ({
  showtimeId: 42,
  movieTitle: 'Interstellar',
  roomName: 'Phòng IMAX 01',
  startTime: '2026-11-16T19:30:00',
  seats,
})

const createAvailableRowSeats = (count = 10) =>
  Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    seatRow: 'A',
    seatNumber: idx + 1,
    seatCode: `A${idx + 1}`,
    seatType: 'STANDARD',
    status: 'AVAILABLE',
    price: 90000,
  }))

describe('UC03 & UC08 - SeatSelectionPage Lock & Group Auto-Allocation UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('locks an available seat on click and handles disabled booked/held seats', async () => {
    const seats = [
      { id: 1, seatRow: 'A', seatNumber: 1, seatCode: 'A1', seatType: 'STANDARD', status: 'AVAILABLE', price: 90000 },
      { id: 2, seatRow: 'A', seatNumber: 2, seatCode: 'A2', seatType: 'STANDARD', status: 'BOOKED', price: 90000 },
      { id: 3, seatRow: 'A', seatNumber: 3, seatCode: 'A3', seatType: 'VIP', status: 'HELD', price: 120000 },
    ]
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap(seats))
    ticketingService.lockSeats.mockResolvedValue({
      expiresAt: new Date(Date.now() + 300000).toISOString(),
      remainingSeconds: 300,
    })

    render(
      <MemoryRouter initialEntries={['/booking/42']}>
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    const seatA1 = await screen.findByRole('button', { name: /Ghế A1/ })
    const seatA2 = screen.getByRole('button', { name: /Ghế A2/ })
    const seatA3 = screen.getByRole('button', { name: /Ghế A3/ })

    expect(seatA2).toBeDisabled()
    expect(seatA3).toBeDisabled()

    fireEvent.click(seatA1)

    await waitFor(() => {
      expect(ticketingService.lockSeats).toHaveBeenCalledWith('42', [1], 'client-token-test-01')
    })
  })

  it('prevents selecting more than 8 seats and shows toast warning', async () => {
    const seats = createAvailableRowSeats(9)
    const preselected = seats.slice(0, 8)
    ticketingService.getShowtimeSeatMap.mockResolvedValue({
      ...buildSeatMap(seats.map((seat) => preselected.includes(seat) ? { ...seat, status: 'SELECTED' } : seat)),
      lockExpiresAt: new Date(Date.now() + 300000).toISOString(),
    })

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/booking/42',
            state: {
              seatMap: buildSeatMap(seats),
              selectedSeats: preselected,
              lockExpiresAt: Date.now() + 300000,
            },
          },
        ]}
      >
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    const seatA9 = await screen.findByRole('button', { name: /Ghế A9/ })
    fireEvent.click(seatA9)

    expect(
      await screen.findByText('Bạn chỉ có thể chọn tối đa 8 ghế trong một lần đặt.')
    ).toBeInTheDocument()
    expect(ticketingService.lockSeats).not.toHaveBeenCalled()
  })

  it('marks contested seat as HELD and displays conflict toast when lockSeats fails with 409', async () => {
    const seats = createAvailableRowSeats(2)
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap(seats))
    ticketingService.lockSeats.mockRejectedValueOnce({
      response: { status: 409, data: { message: 'Ghế A1 đã có khách khác nhanh tay giữ trước.' } },
    })

    render(
      <MemoryRouter initialEntries={['/booking/42']}>
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    const seatA1 = await screen.findByRole('button', { name: /Ghế A1/ })
    fireEvent.click(seatA1)

    expect(
      await screen.findByText('Ghế A1 đã có khách khác nhanh tay giữ trước.')
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Ghế A1/ })).toBeDisabled()
    })
  })

  function renderSeatPage() {
    return render(
      <MemoryRouter initialEntries={['/booking/42']}>
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )
  }

  it('never shows a fabricated seat map on a 503 and allows a retry', async () => {
    ticketingService.getShowtimeSeatMap
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce(buildSeatMap(createAvailableRowSeats(2)))

    renderSeatPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được sơ đồ ghế.')
    expect(screen.queryByRole('button', { name: /Ghế A1,/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tiếp tục: Chọn bắp nước/ })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByRole('button', { name: /Ghế A1,/ })).toBeEnabled()
  })

  it('does not mark an available seat held by another customer on a 503 lock response', async () => {
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap(createAvailableRowSeats(2)))
    ticketingService.lockSeats.mockRejectedValueOnce({ response: { status: 503 } })
    renderSeatPage()

    const seat = await screen.findByRole('button', { name: /Ghế A1,/ })
    fireEvent.click(seat)

    expect(await screen.findByText('Chưa thể giữ ghế. Vui lòng kiểm tra kết nối rồi thử lại.')).toBeInTheDocument()
    expect(seat).toBeEnabled()
    expect(seat).not.toHaveAttribute('title', expect.stringContaining('người giữ chỗ'))
    expect(screen.getByRole('button', { name: /Tiếp tục: Chọn bắp nước/ })).toBeDisabled()
  })

  it('rehydrates the server deadline on reload and does not extend it by selecting a second seat', async () => {
    const [first, second] = createAvailableRowSeats(2)
    ticketingService.getShowtimeSeatMap.mockResolvedValue({
      ...buildSeatMap([{ ...first, status: 'SELECTED' }, second]),
      lockExpiresAt: new Date(Date.now() + 65000).toISOString(),
    })
    ticketingService.lockSeats.mockResolvedValueOnce({
      expiresAt: new Date(Date.now() + 300000).toISOString(),
      remainingSeconds: 300,
    })
    const { container } = renderSeatPage()

    const timer = () => container.querySelector('.booking-timer-pill')
    await waitFor(() => expect(timer()).toHaveTextContent(/01:0[0-5]/))
    expect(screen.getByRole('button', { name: /Tiếp tục: Chọn bắp nước/ })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: /Ghế A2,/ }))
    await screen.findByText('A1, A2')
    expect(timer()).toHaveTextContent(/01:0[0-5]/)
  })

  it('shows an actionable recovery state and blocks proceeding when the deadline is unknown', async () => {
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap([
      { ...createAvailableRowSeats(1)[0], status: 'SELECTED' },
    ]))
    renderSeatPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa xác nhận được thời hạn giữ ghế.')
    expect(screen.getByRole('button', { name: 'Kiểm tra lại' })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Tiếp tục: Chọn bắp nước/ })).toBeDisabled()
    expect(screen.queryByText('05:00')).not.toBeInTheDocument()
  })

  it('invokes group auto-allocation API and applies returned contiguous seats', async () => {
    const seats = createAvailableRowSeats(6)
    const groupAllocated = seats.slice(1, 5)
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap(seats))
    ticketingService.autoAllocateSeats.mockResolvedValueOnce({
      allocatedSeats: groupAllocated,
      lockExpiresAt: new Date(Date.now() + 300000).toISOString(),
      remainingSeconds: 300,
    })

    render(
      <MemoryRouter initialEntries={['/booking/42']}>
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(
      await screen.findByRole('button', {
        name: /Đặt vé nhóm \(2–8 người\): Tự động tìm ghế liền kề/,
      })
    )

    const allocateBtn = await screen.findByRole('button', {
      name: /Tìm & Giữ 4 ghế đẹp nhất/,
    })
    fireEvent.click(allocateBtn)

    await waitFor(() => {
      expect(ticketingService.autoAllocateSeats).toHaveBeenCalledWith('42', {
        groupSize: 4,
        preferredSeatType: 'ANY',
        clientToken: 'client-token-test-01',
        autoLock: true,
      })
    })
  })

  it('returns to the originating movie detail page (or home fallback) when clicking back', async () => {
    ticketingService.getShowtimeSeatMap.mockResolvedValue(buildSeatMap(createAvailableRowSeats(2)))

    const { unmount } = render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/booking/42', state: { returnTo: '/movies/7' } },
        ]}
      >
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
          <Route path="/movies/:id" element={<div>Movie Detail Page 7</div>} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    )

    await screen.findByRole('button', { name: /Ghế A1/ })
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(await screen.findByText('Movie Detail Page 7')).toBeInTheDocument()

    unmount()

    render(
      <MemoryRouter initialEntries={['/booking/42']}>
        <Routes>
          <Route path="/booking/:showtimeId" element={<SeatSelectionPage />} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    )

    await screen.findByRole('button', { name: /Ghế A1/ })
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(await screen.findByText('Home Page')).toBeInTheDocument()
  })
})
