import { apiClient } from '../api/client'

/**
 * Service to interact with the Online Payment Gateway (UC04)
 * Supports VNPAY Sandbox and Mock Payment Fallback Sandbox.
 */
export const paymentService = {
  /**
   * Khởi tạo đơn hàng PENDING và sinh đường dẫn thanh toán (VNPAY Sandbox hoặc Mock Checkout)
   * @param {Object} payload
   * @param {string} [idempotencyKey] Optional Idempotency-Key header to prevent duplicate orders on double-click/retry
   * @returns {Promise<{orderCode: string, paymentUrl: string, paymentMethod: string, amount: number, expiresAt: string}>}
   */
  async createPaymentUrl(payload, idempotencyKey) {
    const config = idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
    const response = await apiClient.post('/v1/payments/create-url', payload, config)
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  },

  /**
   * Xác thực chữ ký số HMAC-SHA512 từ callback của cổng thanh toán VNPAY
   * @param {Object|string} queryParams URLSearchParams or key-value object
   * @returns {Promise<{orderCode: string, success: boolean, transactionId: string, paymentChannel: string, amount: number, message: string, booking: Object}>}
   */
  async verifyCallback(queryParams) {
    let paramsObj = {}
    if (typeof queryParams === 'string') {
      const searchParams = new URLSearchParams(queryParams)
      searchParams.forEach((val, key) => {
        paramsObj[key] = val
      })
    } else if (queryParams instanceof URLSearchParams) {
      queryParams.forEach((val, key) => {
        paramsObj[key] = val
      })
    } else {
      paramsObj = queryParams
    }

    const response = await apiClient.get('/v1/payments/verify-callback', { params: paramsObj })
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  },

  /**
   * Mô phỏng hoàn tất thanh toán (dành cho Mock Fallback Sandbox, VietQR, MoMo)
   * @param {string} orderCode
   * @param {boolean} success
   * @param {string} [channel]
   * @returns {Promise<{orderCode: string, success: boolean, transactionId: string, paymentChannel: string, amount: number, message: string, booking: Object}>}
   */
  async mockComplete(orderCode, success, channel = 'MOCK_FALLBACK') {
    const response = await apiClient.post('/v1/payments/mock-complete', {
      orderCode,
      success: Boolean(success),
      channel
    })
    if (response.data && response.data.data) {
      return response.data.data
    }
    return response.data
  }
}

