import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { apiClient } from '../api/client'
import { FnbDrawer } from '../components/common/FnbDrawer'
import { FnbHandoverAction } from '../components/staff/FnbHandoverStatus'
import { FnbSelectionPage } from '../pages/customer/FnbSelectionPage'
import { StaffFnbPage } from '../pages/staff/StaffFnbPage'

vi.mock('../api/client', () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }))
vi.mock('@yudiel/react-qr-scanner', () => ({ prepareZXingModule: vi.fn(), Scanner: () => null }))
const member = { id: 7, fullName: 'Test member' }
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: member }) }))

const response = (data) => ({ data: { data } })
const cancelled = { receiptCode: 'FNB-TEST', fulfillmentStatus: 'CANCELLED', items: [] }
const item = { id: 1, itemName: 'Combo A', unitPrice: 40000, stockQuantity: 10 }
const coupon = { code: 'OFF20', discountAmount: 20000, discountValue: 20000 }
const click = (name) => fireEvent.click(screen.getByRole('button', { name }))

function renderBooking() {
  const state = {
    seatMap: { movieTitle: 'Interstellar', roomName: 'Phòng 1', startTime: '2026-12-19T19:00:00' },
    selectedSeats: [{ id: 1, seatCode: 'A1', price: 385000 }]
  }
  render(
    <MemoryRouter initialEntries={[{ pathname: '/booking/1/fnb', state }]}>
      <Routes>
        <Route path="/booking/:showtimeId/fnb" element={<FnbSelectionPage />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  apiClient.get.mockImplementation(async (url) => response(url.endsWith('/items') ? [item] : [coupon]))
  apiClient.post.mockResolvedValue(response(coupon))
})

describe('F&B handover', () => {
  it('labels a cancelled order and hides the handover action', () => {
    render(<FnbHandoverAction order={cancelled} onChange={vi.fn()} />)
    expect(screen.getByText('Đã hủy')).toBeInTheDocument()
    expect(screen.queryByText('Chờ giao')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Xác nhận đã giao/ })).not.toBeInTheDocument()
  })

  it('filters for cancelled orders without exposing a quick handover action', async () => {
    apiClient.get.mockResolvedValue(response({ items: [cancelled] }))
    render(<MemoryRouter><StaffFnbPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('tab', { name: 'Lịch sử giao món' }))
    await screen.findByText('FNB-TEST')
    click('Tất cả')
    fireEvent.click(screen.getByRole('option', { name: 'Đã hủy' }))
    const row = await screen.findByRole('row', { name: /FNB-TEST/ })
    expect(within(row).getByText('Đã hủy')).toBeInTheDocument()
    expect(within(row).queryByRole('button', { name: 'Xác nhận giao' })).not.toBeInTheDocument()
    expect(apiClient.get).toHaveBeenLastCalledWith('/v1/staff/fnb/orders', {
      params: expect.objectContaining({ status: 'CANCELLED' })
    })
  })
})

describe('F&B coupon preview', () => {
  it('uses booking channel for list vouchers, rounds points on net spend and clears the quote on cart edits', async () => {
    renderBooking()
    await screen.findByText(/Tích lũy ngay 19 điểm thưởng/)
    click('Tiếp tục thanh toán vé')
    click(/Danh sách voucher/)
    click('Áp dụng')
    await screen.findByText('ĐÃ ÁP DỤNG')
    expect(apiClient.post).toHaveBeenCalledWith('/v1/fnb/coupons/validate', {
      code: 'OFF20', orderAmount: 385000, channel: 'WEB_BOOKING'
    })
    expect(screen.getByText(/Tích lũy ngay 18 điểm thưởng/)).toBeInTheDocument()
    click('Đóng')
    click('Tăng số lượng Combo A')
    expect(screen.getByText(/Tích lũy ngay 21 điểm thưởng/)).toBeInTheDocument()
    click('Tiếp tục thanh toán')
    expect(screen.queryByText('ĐÃ ÁP DỤNG')).not.toBeInTheDocument()
  })

  it('ignores stale booking previews that arrive after the cart changed', async () => {
    const delayed = Promise.withResolvers()
    apiClient.post.mockReturnValueOnce(delayed.promise)
    renderBooking()
    await screen.findByText(/Tích lũy ngay 19 điểm thưởng/)
    click('Tiếp tục thanh toán vé')
    fireEvent.change(screen.getByPlaceholderText(/Nhập mã voucher/), { target: { value: 'OFF20' } })
    click('Áp dụng')
    expect(screen.getByRole('button', { name: 'Xác nhận & Thanh toán' })).toBeDisabled()
    click('Đóng')
    click('Tăng số lượng Combo A')
    await act(async () => { delayed.resolve(response(coupon)) })
    click('Tiếp tục thanh toán')
    expect(screen.queryByText('ĐÃ ÁP DỤNG')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled()
  })

  it('uses POS for standalone orders and removes discounts when quantity changes', async () => {
    render(<MemoryRouter><FnbDrawer isOpen onClose={vi.fn()} /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Thêm Combo A' }))
    click(/Tiến hành đặt/)
    expect(screen.queryByText(/Tích lũy ngay 5% điểm thưởng/)).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText(/Nhập mã \(VD/), { target: { value: 'off20' } })
    click('Áp dụng')
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/v1/fnb/coupons/validate', {
      code: 'OFF20', orderAmount: 40000, channel: 'CONCESSION_POS'
    }))
    await screen.findByText('Gỡ bỏ')
    click('Quay lại')
    click('Thêm Combo A')
    click(/Tiến hành đặt/)
    expect(screen.queryByText('Gỡ bỏ')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled()
  })
})
