import { apiClient } from '../api/client'

export const loyaltyService = {
  /**
   * Fetch current authenticated user's loyalty profile, card, points, tier, and history.
   */
  async getMyProfile() {
    const response = await apiClient.get('/v1/loyalty/me')
    const profile = response.data?.data ?? response.data
    if (!profile) {
      throw new Error('Không tải được thông tin thành viên.')
    }
    return profile
  },

  /**
   * Redeem loyalty points for a voucher.
   */
  async redeemReward(rewardId) {
    const response = await apiClient.post('/v1/loyalty/redeem', { rewardId })
    const data = response.data?.data ?? response.data
    if (!data) {
      throw new Error('Không thể đổi ưu đãi. Vui lòng thử lại sau.')
    }
    return data
  }
}
