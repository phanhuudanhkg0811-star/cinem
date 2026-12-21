import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import MockPaymentPage from '../pages/customer/MockPaymentPage'
import PaymentCallbackPage from '../pages/customer/PaymentCallbackPage'
import { paymentService } from '../services/paymentService'
import { ticketingService } from '../services/ticketingService'

vi.mock('../services/paymentService', () => ({paymentService: {mockComplete: vi.fn(), verifyCallback: vi.fn()}}))
vi.mock('../services/ticketingService', () => ({ticketingService: {getBookingByCode: vi.fn()}}))

function display(path, state) {
  return render(
    <MemoryRouter initialEntries={[{pathname:path.split('?')[0], search:'?'+path.split('?')[1], state}]}>
      <Routes>
        <Route path="/payment/mock-checkout" element={<MockPaymentPage />} />
        <Route path="/payment/callback" element={<PaymentCallbackPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('payment status recovery', () => {
  beforeEach(() => vi.resetAllMocks())

  it('keeps the order reference and prevents an immediate repeat on a 500', async () => {
    paymentService.mockComplete.mockRejectedValue({response:{status:500,data:{message:'internal JDBC detail'}}})
    display('/payment/mock-checkout?orderCode=QA-001&amount=120000&channel=MOMO')
    const confirm = screen.getByRole('button',{name:/xác nhận thanh toán thành công/i})
    fireEvent.click(confirm)
    expect(await screen.findByRole('alert')).toHaveTextContent(/chưa xác nhận/i)
    expect(screen.queryByText(/internal JDBC detail/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link',{name:/tra cứu trạng thái/i})).toHaveAttribute('href','/my-tickets')
    expect(screen.getByText('QA-001')).toBeInTheDocument()
    expect(confirm).toBeDisabled()
    expect(paymentService.mockComplete).toHaveBeenCalledTimes(1)
  })

  it('does not show success when the refreshed callback cannot verify a booking', async () => {
    ticketingService.getBookingByCode.mockRejectedValue(new Error('offline'))
    display('/payment/callback?orderCode=QA-002&mockSuccess=true&channel=MOMO')
    expect(await screen.findByRole('heading',{name:/chưa xác nhận/i})).toBeInTheDocument()
    expect(screen.queryByRole('heading',{name:/thanh toán thành công/i})).not.toBeInTheDocument()
  })

  it('shows success for an actual PAID response and displays the API startTime', async () => {
    ticketingService.getBookingByCode.mockResolvedValue({
      orderCode:'QA-003',status:'PAID',totalAmount:130000, movieTitle:'QA Film',
      roomName:'Room 1',startTime:'2026-12-13T11:00:00Z',tickets:[],
    })
    display('/payment/callback?orderCode=QA-003&mockSuccess=true&channel=MOMO')
    expect(await screen.findByRole('heading',{name:/thanh toán thành công/i})).toBeInTheDocument()
    expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument()
    expect(screen.getByText(/13\/12\/2026/)).toBeInTheDocument()
  })
})
