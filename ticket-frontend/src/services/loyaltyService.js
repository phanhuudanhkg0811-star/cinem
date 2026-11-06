import { apiClient } from '../api/client'

/**
 * Mock loyalty profile for offline / demo mode
 */
const MOCK_LOYALTY_PROFILES = {
  // User 4: Phan Hữu Danh (Gold Member)
  4: {
    userId: 4,
    fullName: 'Phan Hữu Danh',
    email: 'customer@cinem.vn',
    phoneNumber: '0909876543',
    membershipTier: 'GOLD',
    currentPoints: 250,
    nextTier: 'PLATINUM',
    pointsToNextTier: 250,
    progressPercentage: 50,
    tierBenefits: [
      'Tích lũy 5% giá trị mọi đơn hàng vé & F&B trực tuyến',
      'Miễn phụ thu ghế đôi Sweetbox vào ngày Thứ Tư hàng tuần',
      'Tặng 01 combo bắp nước lớn vào tháng sinh nhật',
      'Đặc quyền truy cập sớm các suất chiếu đặc biệt (Sneak Show)'
    ],
    availableRewards: [
      {
        id: 'VOUCHER_20K',
        title: 'Voucher Giảm 20.000đ Vé Phim',
        description: 'Áp dụng cho đơn vé xem phim từ 60.000đ tại Cinem',
        pointsCost: 20,
        discountType: 'FIXED_AMOUNT',
        discountValue: 20000,
        minOrderAmount: 60000,
        badge: 'Tiết kiệm'
      },
      {
        id: 'FREE_POPCORN',
        title: 'Bắp Rang Bơ (Ngọt) Miễn Phí',
        description: '01 Bắp rang bơ ngọt vị truyền thống thơm lừng trị giá 55.000đ',
        pointsCost: 50,
        discountType: 'FIXED_AMOUNT',
        discountValue: 55000,
        minOrderAmount: 0,
        badge: 'Hot'
      },
      {
        id: 'VOUCHER_50K',
        title: 'Voucher Giảm 50.000đ Combo F&B',
        description: 'Áp dụng cho combo bắp nước từ 100.000đ khi đặt online',
        pointsCost: 50,
        discountType: 'FIXED_AMOUNT',
        discountValue: 50000,
        minOrderAmount: 100000,
        badge: 'Phổ biến'
      },
      {
        id: 'FREE_TICKET_2D',
        title: '01 Vé Phim 2D Miễn Phí',
        description: 'Miễn phí 100% vé xem phim 2D tiêu chuẩn mọi khung giờ',
        pointsCost: 100,
        discountType: 'FIXED_AMOUNT',
        discountValue: 100000,
        minOrderAmount: 0,
        badge: 'VIP'
      }
    ],
    transactions: [
      {
        txnId: 103,
        pointDelta: 6,
        reason: 'Tích lũy 5% điểm từ đơn hàng #CNM-20261105-88A1F2',
        bookingOrderId: 1,
        transactionTime: '2026-11-05T18:30:00Z'
      },
      {
        txnId: 102,
        pointDelta: -20,
        reason: 'Đổi ưu đãi: Voucher Giảm 20.000đ Vé Phim',
        bookingOrderId: null,
        transactionTime: '2026-11-04T14:15:00Z'
      },
      {
        txnId: 101,
        pointDelta: 264,
        reason: 'Khởi tạo tài khoản thành viên Cinem Gold',
        bookingOrderId: null,
        transactionTime: '2026-11-01T09:00:00Z'
      }
    ]
  },
  // Default Silver profile
  default: {
    userId: 5,
    fullName: 'Nguyễn Thị Mai',
    email: 'customer2@cinem.vn',
    phoneNumber: '0918765432',
    membershipTier: 'SILVER',
    currentPoints: 60,
    nextTier: 'GOLD',
    pointsToNextTier: 90,
    progressPercentage: 40,
    tierBenefits: [
      'Tích lũy 5% giá trị mọi đơn hàng vé & F&B trực tuyến',
      'Tận hưởng ưu đãi đồng giá vé vào Thứ Tư Vui Vẻ',
      'Tặng bắp rang bơ trong tuần sinh nhật',
      'Tham gia tích điểm đổi voucher giảm giá và vé 2D miễn phí'
    ],
    availableRewards: [
      {
        id: 'VOUCHER_20K',
        title: 'Voucher Giảm 20.000đ Vé Phim',
        description: 'Áp dụng cho đơn vé xem phim từ 60.000đ tại Cinem',
        pointsCost: 20,
        discountType: 'FIXED_AMOUNT',
        discountValue: 20000,
        minOrderAmount: 60000,
        badge: 'Tiết kiệm'
      },
      {
        id: 'FREE_POPCORN',
        title: 'Bắp Rang Bơ (Ngọt) Miễn Phí',
        description: '01 Bắp rang bơ ngọt vị truyền thống thơm lừng trị giá 55.000đ',
        pointsCost: 50,
        discountType: 'FIXED_AMOUNT',
        discountValue: 55000,
        minOrderAmount: 0,
        badge: 'Hot'
      },
      {
        id: 'VOUCHER_50K',
        title: 'Voucher Giảm 50.000đ Combo F&B',
        description: 'Áp dụng cho combo bắp nước từ 100.000đ khi đặt online',
        pointsCost: 50,
        discountType: 'FIXED_AMOUNT',
        discountValue: 50000,
        minOrderAmount: 100000,
        badge: 'Phổ biến'
      },
      {
        id: 'FREE_TICKET_2D',
        title: '01 Vé Phim 2D Miễn Phí',
        description: 'Miễn phí 100% vé xem phim 2D tiêu chuẩn mọi khung giờ',
        pointsCost: 100,
        discountType: 'FIXED_AMOUNT',
        discountValue: 100000,
        minOrderAmount: 0,
        badge: 'VIP'
      }
    ],
    transactions: [
      {
        txnId: 201,
        pointDelta: 60,
        reason: 'Khởi tạo tài khoản thành viên Cinem Silver',
        bookingOrderId: null,
        transactionTime: '2026-11-03T11:00:00Z'
      }
    ]
  }
}

export const loyaltyService = {
  /**
   * Fetch current user's loyalty profile, card, points, tier, and history.
   */
  async getMyProfile(user) {
    try {
      const response = await apiClient.get('/v1/loyalty/me')
      if (response.data?.data) {
        return response.data.data
      }
    } catch {
      // Offline fallback
    }

    const uid = user?.id || 4
    const base = MOCK_LOYALTY_PROFILES[uid] || MOCK_LOYALTY_PROFILES.default
    return {
      ...base,
      fullName: user?.fullName || base.fullName,
      email: user?.email || base.email,
      phoneNumber: user?.phoneNumber || base.phoneNumber
    }
  },

  /**
   * Redeem loyalty points for a voucher.
   */
  async redeemReward(rewardId, user) {
    try {
      const response = await apiClient.post('/v1/loyalty/redeem', { rewardId })
      if (response.data?.data) {
        return response.data.data
      }
    } catch {
      // Offline fallback
    }

    const uid = user?.id || 4
    const profile = MOCK_LOYALTY_PROFILES[uid] || MOCK_LOYALTY_PROFILES.default
    const reward = profile.availableRewards.find((r) => r.id === rewardId)

    if (!reward) {
      throw new Error('Ưu đãi không tồn tại hoặc đã hết hạn')
    }
    if (profile.currentPoints < reward.pointsCost) {
      throw new Error(`Bạn cần tối thiểu ${reward.pointsCost} điểm để đổi ưu đãi này (hiện có: ${profile.currentPoints} điểm)`)
    }

    profile.currentPoints -= reward.pointsCost
    const randomHex = Math.random().toString(36).substring(2, 8).toUpperCase()
    const voucherCode = `CNM-${profile.membershipTier}-${randomHex}`
    const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString()

    profile.transactions.unshift({
      txnId: Date.now(),
      pointDelta: -reward.pointsCost,
      reason: `Đổi ưu đãi: ${reward.title}`,
      bookingOrderId: null,
      transactionTime: new Date().toISOString()
    })

    return {
      voucherCode,
      title: reward.title,
      description: reward.description,
      pointsDeducted: reward.pointsCost,
      remainingPoints: profile.currentPoints,
      expiresAt
    }
  }
}

