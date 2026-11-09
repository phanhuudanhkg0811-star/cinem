import { apiClient } from '../api/client'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  )
}

export const staffFnbService = {
  /** Tra cứu đơn bắp nước theo QR vé / mã vé / mã đơn / mã biên nhận (chỉ đọc). */
  async lookup({ qrPayload, code } = {}) {
    const response = await apiClient.post('/v1/staff/fnb/lookup', cleanParams({ qrPayload, code }))
    return response.data?.data
  },

  /** Xác nhận đã giao bắp nước. */
  async fulfill(receiptCode) {
    const response = await apiClient.post(
      `/v1/staff/fnb/orders/${encodeURIComponent(receiptCode)}/fulfill`
    )
    return response.data?.data
  },

  /** Lịch sử giao món: { items, page, limit, totalItems, totalPages }. */
  async listOrders({ status, from, to, q, page, limit } = {}) {
    const response = await apiClient.get('/v1/staff/fnb/orders', {
      params: cleanParams({ status, from, to, q, page, limit })
    })
    return response.data?.data
  }
}
