import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MemberProfilePage } from '../pages/customer/MemberProfilePage'
import { useAuth } from '../hooks/useAuth'
import { loyaltyService } from '../services/loyaltyService'
import { fnbService } from '../services/fnbService'

vi.mock('../components/layout/CustomerLayout', () => ({
  CustomerLayout: ({ children }) => <div>{children}</div>,
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/loyaltyService', () => ({
  loyaltyService: {
    getMyProfile: vi.fn(),
    redeemReward: vi.fn(),
  },
}))

vi.mock('../services/fnbService', () => ({
  fnbService: {
    getCoupons: vi.fn(),
  },
}))

const sampleCoupons = [
  {
    id: 1,
    code: 'VIPMEMBER',
    description: 'Giảm trực tiếp 25.000đ',
    discountType: 'FIXED_AMOUNT',
    discountValue: 25000,
    minOrderAmount: 70000,
    maxDiscountAmount: 25000,
    expiresAt: '2027-03-10T08:00:00Z',
  },
  {
    id: 2,
    code: 'BFIMAX40',
    description: 'Giảm 40% tối đa 60.000đ',
    discountType: 'PERCENTAGE',
    discountValue: 40,
    minOrderAmount: 100000,
    maxDiscountAmount: 60000,
    expiresAt: '2027-01-24T08:00:00Z',
  },
  {
    id: 3,
    code: 'POPCORN10',
    description: 'Giảm 10% tối đa 30.000đ',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 50000,
    maxDiscountAmount: 30000,
    expiresAt: '2027-01-09T08:00:00Z',
  },
]

function getRenderedVoucherCodes(container) {
  return Array.from(container.querySelectorAll('.voucher-ticket-code')).map((el) => el.textContent)
}

describe('UC10 & UC19 - MemberProfilePage Voucher Vault Sorting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockReturnValue({
      user: { id: 7, fullName: 'Nguyen Van A', email: 'a@cinem.vn' },
      refreshLoyalty: vi.fn(),
      syncLoyalty: vi.fn(),
    })
    loyaltyService.getMyProfile.mockResolvedValue({
      userId: 7,
      fullName: 'Nguyen Van A',
      membershipTier: 'SILVER',
      currentPoints: 120,
      nextTier: 'GOLD',
      pointsToNextTier: 380,
      progressPercentage: 24,
      tierBenefits: [],
      availableRewards: [],
      transactions: [],
    })
    fnbService.getCoupons.mockResolvedValue(sampleCoupons)
  })

  it('sorts vouchers by expiring soon by default and supports highest discount & lowest min order', async () => {
    const { container } = render(
      <MemoryRouter>
        <MemberProfilePage />
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('tab', { name: /Danh sách voucher/ }))

    // Default: EXPIRING_SOON -> POPCORN10 (Jan 9), BFIMAX40 (Jan 24), VIPMEMBER (Mar 10)
    await screen.findByText('POPCORN10')
    expect(getRenderedVoucherCodes(container)).toEqual(['POPCORN10', 'BFIMAX40', 'VIPMEMBER'])

    // Switch to HIGHEST_DISCOUNT -> BFIMAX40 (60k), POPCORN10 (30k), VIPMEMBER (25k)
    const trigger = container.querySelector('#voucherSortSelect .custom-select-trigger')
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('option', { name: 'Ưu đãi cao nhất' }))
    expect(getRenderedVoucherCodes(container)).toEqual(['BFIMAX40', 'POPCORN10', 'VIPMEMBER'])

    // Switch to LOWEST_MIN_ORDER -> POPCORN10 (50k), VIPMEMBER (70k), BFIMAX40 (100k)
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('option', { name: 'Đơn tối thiểu thấp nhất' }))
    expect(getRenderedVoucherCodes(container)).toEqual(['POPCORN10', 'VIPMEMBER', 'BFIMAX40'])

    // Switch to NEWEST -> preserves API order
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('option', { name: 'Mới nhất' }))
    expect(getRenderedVoucherCodes(container)).toEqual(['VIPMEMBER', 'BFIMAX40', 'POPCORN10'])
  })
})
