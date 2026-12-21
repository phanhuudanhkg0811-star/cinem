import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TicketStub } from '../components/ticket/TicketStub'
import { FnbReceiptModal } from '../components/ticket/FnbReceiptModal'
import { BookingHistoryPage } from '../pages/customer/BookingHistoryPage'
import { ticketService } from '../services/ticketService'
import { fnbService } from '../services/fnbService'

vi.mock('../services/ticketService', () => ({
  ticketService: { getMyOrders: vi.fn(), getTicketDetail: vi.fn() },
}))
vi.mock('../services/fnbService', () => ({ fnbService: { getMyOrders: vi.fn() } }))
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }))
vi.mock('../components/layout/CustomerLayout', () => ({ CustomerLayout: ({ children }) => children }))
vi.mock('qrcode.react', () => ({ QRCodeSVG: ({ value }) => <span data-testid="qr">{value}</span> }))
vi.mock('html2canvas', () => ({ default: vi.fn() }))
vi.mock('jspdf', () => ({ default: vi.fn() }))

const ticket = { ticketCode: 'TCK-1', ticketUuid: 'seat-1', seatCode: 'A01', status: 'ISSUED', qrPayload: 'qr-1' }
const paid = { status: 'PAID', orderCode: 'CNM-1', tickets: [ticket] }
const cancelledFood = { posReceiptCode: 'FNB-1', fulfillmentStatus: 'CANCELLED' }

function expectNoPass() {
  expect(screen.queryByTestId('qr')).not.toBeInTheDocument()
  expect(screen.queryByText('HỢP LỆ')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /PDF|Lưu ảnh PNG|In vé/ })).not.toBeInTheDocument()
}

beforeEach(() => {
  vi.clearAllMocks()
  ticketService.getTicketDetail.mockResolvedValue(null)
})

describe('UC05: only show passes for paid bookings and actual tickets', () => {
  it.each([
    ['PENDING_PAYMENT', 'Chờ thanh toán'],
    ['PAYMENT_FAILED', 'Thanh toán thất bại'],
    ['CANCELLED', 'Đã hủy'],
    [undefined, 'Chưa xác nhận thanh toán'],
  ])('does not render or load a ticket for %s even with an issued ticket row', (status, label) => {
    render(<TicketStub order={{ ...paid, status }} />)
    expect(screen.getByRole('status')).toHaveTextContent(label)
    expectNoPass()
    expect(ticketService.getTicketDetail).not.toHaveBeenCalled()
  })

  it.each([
    ['no ticket', []],
    ['no payload', [{ ...ticket, qrPayload: '  ' }]],
    ['cancelled', [{ ...ticket, status: 'CANCELLED' }]],
    ['no ticket status', [{ ...ticket, status: undefined }]],
  ])('does not invent a pass for a paid order with %s', (_, tickets) => {
    render(<TicketStub order={{ ...paid, tickets }} isGuest />)
    expect(screen.getByRole('status')).toHaveTextContent('Đã thanh toán · Chưa có vé điện tử khả dụng')
    expectNoPass()
  })

  it('shows a real guest pass, then a checked-in receipt without reusing the first QR', () => {
    const used = { ...ticket, ticketCode: 'TCK-2', ticketUuid: 'seat-2', seatCode: 'A02', status: 'CHECKED_IN' }
    render(<TicketStub order={{ ...paid, tickets: [ticket, used] }} isGuest />)
    expect(screen.getByTestId('qr')).toHaveTextContent('qr-1')
    expect(screen.getByText('HỢP LỆ')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tải vé PDF' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: /Ghế A02/ }))
    expect(screen.getByText('ĐÃ SOÁT VÉ')).toBeInTheDocument()
    expectNoPass()
    expect(ticketService.getTicketDetail).not.toHaveBeenCalled()
  })

  it('opens only the paid history row and respects an updated checked-in detail', async () => {
    ticketService.getMyOrders.mockResolvedValue({ items: [
      { ...paid, status: 'PENDING_PAYMENT', orderCode: 'CNM-2', viewingStatus: 'WATCHED' },
      { ...paid, tickets: [], orderCode: 'CNM-3' },
      paid,
    ] })
    ticketService.getTicketDetail.mockResolvedValue({ ...ticket, status: 'CHECKED_IN' })
    render(<MemoryRouter><BookingHistoryPage /></MemoryRouter>)
    const pendingCard = (await screen.findByText('CNM-2')).closest('.order-card')
    expect(within(pendingCard).getByText('Chờ thanh toán')).toBeInTheDocument()
    expect(within(pendingCard).queryByText('Đã xem')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa có vé điện tử khả dụng')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xem vé điện tử' }))
    expect(await screen.findByText('ĐÃ SOÁT VÉ')).toBeInTheDocument()
    expect(ticketService.getTicketDetail).toHaveBeenCalledWith('seat-1')
    expectNoPass()
  })
})

describe('Cancelled F&B receipts', () => {
  it('does not offer a cancelled order for pickup in history', async () => {
    fnbService.getMyOrders.mockResolvedValue([cancelledFood])
    render(<MemoryRouter initialEntries={['/history?tab=fnb']}><BookingHistoryPage /></MemoryRouter>)
    const card = (await screen.findByText('FNB-1')).closest('.order-card')
    expect(within(card).getByText('Đã hủy')).toBeInTheDocument()
    expect(within(card).queryByText('Chờ nhận tại quầy')).not.toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: /Xem mã nhận món/ })).not.toBeInTheDocument()
  })

  it('does not issue a pickup QR for a cancelled guest order', () => {
    render(<FnbReceiptModal order={cancelledFood} />)
    expect(screen.getByRole('status')).toHaveTextContent('FNB-1 đã hủy')
    expect(screen.queryByTestId('qr')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tải ảnh|In phiếu/ })).not.toBeInTheDocument()
  })
})
