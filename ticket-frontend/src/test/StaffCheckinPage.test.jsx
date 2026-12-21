import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { StaffCheckinPage } from '../pages/staff/StaffCheckinPage'
import { useAuth } from '../hooks/useAuth'
import { ticketService } from '../services/ticketService'

vi.mock('@yudiel/react-qr-scanner', () => ({
  prepareZXingModule: vi.fn(),
  Scanner: ({ onScan, onError }) => (
    <>
      <button onClick={() => onScan([{ rawValue: 'qr-ticket' }])}>Quét thử</button>
      <button onClick={() => onError(new Error('Không có quyền'))}>Lỗi camera</button>
    </>
  )
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn()
}))

vi.mock('../services/ticketService', () => ({
  ticketService: {
    checkin: vi.fn(),
    manualCheckin: vi.fn()
  }
}))

vi.mock('../utils/scanFeedback', () => ({
  playAdmitFeedback: vi.fn(),
  playDenyFeedback: vi.fn()
}))

vi.mock('../components/staff/FnbHandoverStatus', () => ({
  FnbHandoverAction: () => null
}))

describe('UC15 - StaffCheckinPage QR & Manual Ticket Verification UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    useAuth.mockReturnValue({
      user: { fullName: 'Nhan Vien A', email: 'staff@cinem.vn', role: 'ROLE_STAFF' }
    })
  })

  it('renders idle ready state initially and admits valid manual ticket check-in', async () => {
    ticketService.manualCheckin.mockResolvedValueOnce({
      admitted: true,
      outcome: 'ADMITTED',
      message: 'Vé hợp lệ. Mời khán giả vào phòng chiếu.',
      checkedInAt: '2026-11-16T19:15:00',
      checkedInByName: 'Nhan Vien A',
      ticket: {
        seatCode: 'G7',
        movieTitle: 'Interstellar',
        roomName: 'Phòng 02',
        roomType: 'IMAX',
        startTime: '2026-11-16T19:30:00'
      },
      fnbLines: []
    })

    render(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <Routes>
          <Route path="/staff/checkin" element={<StaffCheckinPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Sẵn sàng quét')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Cổng soát vé'), {
      target: { value: 'GATE-1' }
    })
    const codeInput = screen.getByLabelText(/Nhập mã vé/)
    fireEvent.change(codeInput, { target: { value: 'tck-123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Soát vé' }))

    await waitFor(() => {
      expect(ticketService.manualCheckin).toHaveBeenCalledWith('TCK-123456', 'GATE-1')
    })

    expect(await screen.findByText('Mời vào rạp')).toBeInTheDocument()
    expect(screen.getAllByText('G7')).toHaveLength(2)
  })

  it('displays DENY card when manual ticket is already checked in or invalid', async () => {
    ticketService.manualCheckin.mockResolvedValueOnce({
      admitted: false,
      outcome: 'ALREADY_CHECKED_IN',
      message: 'Vé TCK-USED đã được soát vào rạp trước đó.',
      ticket: {
        seatCode: 'H1',
        movieTitle: 'Interstellar',
        roomName: 'Phòng 02',
        roomType: 'STANDARD',
        startTime: '2026-11-16T19:30:00'
      }
    })

    render(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <Routes>
          <Route path="/staff/checkin" element={<StaffCheckinPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/Nhập mã vé/), {
      target: { value: 'TCK-USED' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Soát vé' }))

    expect(await screen.findByRole('heading', { name: 'Từ chối' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Vé TCK-USED đã được soát vào rạp trước đó.')
  })

  it('keeps keyboard focus on the result and returns it to the code field for the next ticket', async () => {
    ticketService.manualCheckin.mockResolvedValueOnce({
      admitted: false,
      outcome: 'NOT_FOUND',
      message: 'Không tìm thấy vé.'
    })

    render(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <Routes>
          <Route path="/staff/checkin" element={<StaffCheckinPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/Nhập mã vé/), { target: { value: 'TCK-NONE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Soát vé' }))

    const next = await screen.findByRole('button', { name: 'Quét tiếp' })
    expect(next).toHaveFocus()

    fireEvent.click(next)
    await waitFor(() => expect(screen.getByLabelText(/Nhập mã vé/)).toHaveFocus())
  })

  it('opens the camera on request and waits for the next scan after a result', async () => {
    ticketService.checkin.mockResolvedValueOnce({
      admitted: false,
      outcome: 'INVALID_QR',
      message: 'Sai mã QR',
      ticket: null
    })
    render(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <StaffCheckinPage />
      </MemoryRouter>
    )
    expect(screen.queryByText('Quét thử')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bật camera' }))
    fireEvent.click(screen.getByText('Quét thử'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sai mã QR')
    expect(ticketService.checkin).toHaveBeenCalledOnce()
    expect(screen.queryByText('Quét thử')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quét tiếp' }))
    expect(screen.getByText('Quét thử')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Phim' })).not.toBeInTheDocument()
  })

  it('clears a stale camera error after a manual check and the next ticket action', async () => {
    ticketService.manualCheckin.mockResolvedValueOnce({ admitted: false, outcome: 'NOT_FOUND', message: 'Không tìm thấy vé.' })
    render(<MemoryRouter initialEntries={['/staff/checkin']}><StaffCheckinPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Bật camera' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lỗi camera' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Không mở được camera')
    fireEvent.change(screen.getByLabelText(/Nhập mã vé/), { target: { value: 'TCK-NONE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Soát vé' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Quét tiếp' }))
    expect(screen.getByLabelText(/Nhập mã vé/)).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows Admin back-navigation button only for ROLE_ADMIN alongside Home button', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <Routes>
          <Route path="/staff/checkin" element={<StaffCheckinPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: 'Trang quản trị' })).not.toBeInTheDocument()

    useAuth.mockReturnValue({
      user: { fullName: 'System Administrator', email: 'admin@cinem.vn', role: 'ROLE_ADMIN' }
    })
    rerender(
      <MemoryRouter initialEntries={['/staff/checkin']}>
        <Routes>
          <Route path="/staff/checkin" element={<StaffCheckinPage />} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: 'Trang quản trị' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/')
  })
})
