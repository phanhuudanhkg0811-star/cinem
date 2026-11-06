import { apiClient } from '../api/client'

export const fnbService = {
  /**
   * Lấy danh sách các món bắp nước đang phục vụ
   */
  async getItems() {
    const response = await apiClient.get('/v1/fnb/items')
    return response.data.data
  },

  /**
   * Lấy danh sách các mã giảm giá / voucher đang hoạt động
   */
  async getCoupons() {
    const response = await apiClient.get('/v1/fnb/coupons')
    return response.data.data
  },

  /**
   * Kiểm tra và tính toán số tiền giảm giá từ mã coupon
   */
  async validateCoupon(code, orderAmount) {
    const response = await apiClient.post('/v1/fnb/coupons/validate', {
      code,
      orderAmount
    })
    return response.data.data
  },

  /**
   * Tạo đơn hàng bắp nước (Guest hoặc Member)
   */
  async createOrder(payload) {
    const response = await apiClient.post('/v1/fnb/orders', payload)
    return response.data.data
  },

  /**
   * Lấy chi tiết đơn hàng theo mã biên nhận
   */
  async getOrderByReceipt(receiptCode) {
    const response = await apiClient.get(`/v1/fnb/orders/${receiptCode}`)
    return response.data.data
  },

  /**
   * Lấy lịch sử đơn bắp nước của thành viên đăng nhập
   */
  async getMyOrders(status) {
    const response = await apiClient.get('/v1/fnb/my-orders', {
      params: status ? { status } : {}
    })
    return response.data.data
  },

  /**
   * Tra cứu đơn bắp nước cho khách vãng lai
   */
  async lookupGuestOrder(code, email) {
    const response = await apiClient.get('/v1/fnb/lookup', {
      params: { code, email }
    })
    return response.data.data
  },

  /**
   * Nhân viên xác nhận hoàn thành nhận món tại quầy
   */
  async fulfillOrder(receiptCode) {
    const response = await apiClient.put(`/v1/fnb/orders/${receiptCode}/fulfill`)
    return response.data.data
  }
}
