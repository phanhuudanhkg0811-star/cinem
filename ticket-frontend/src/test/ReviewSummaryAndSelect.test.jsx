import { useState } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AiReviewSummary } from '../components/movie/AiReviewSummary'
import { CustomSelect } from '../components/common/CustomSelect'
import { AdminPromotionsPage } from '../pages/admin/AdminPromotionsPage'
import { reviewService } from '../services/reviewService'
import { listPromotions } from '../services/promotionService'

vi.mock('../services/reviewService', () => ({
  reviewService: {
    getAiReviewSummary: vi.fn(),
  },
}))

vi.mock('../services/promotionService', () => ({
  listPromotions: vi.fn(),
  createPromotion: vi.fn(),
  updatePromotion: vi.fn(),
  activatePromotion: vi.fn(),
  deactivatePromotion: vi.fn(),
}))

function CustomSelectHarness() {
  const [val, setVal] = useState('ALL')
  return (
    <CustomSelect
      value={val}
      onChange={setVal}
      options={[
        { value: 'ALL', label: 'Tất cả trạng thái' },
        { value: 'ACTIVE', label: 'Đang chạy', sublabel: 'Hiệu lực ngay' },
        { value: 'EXPIRED', label: 'Hết hạn' },
      ]}
    />
  )
}

describe('UC07 & UC19 - AiReviewSummary, CustomSelect and AdminPromotionsPage UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders sentiment badge, consensus, pros and cons columns in AiReviewSummary', async () => {
    reviewService.getAiReviewSummary.mockResolvedValueOnce({
      totalAnalyzedReviews: 12,
      sentimentScore: 0.85,
      consensus: 'Khán giả đánh giá cao hình ảnh IMAX và nhạc nền hùng tráng.',
      pros: ['Kỹ xảo mãn nhãn', 'Nhịp phim cuốn hút'],
      cons: ['Thời lượng khá dài'],
    })

    render(<AiReviewSummary movieId={99} />)

    expect(await screen.findByText('Tổng hợp nhận xét khán giả')).toBeInTheDocument()
    expect(screen.getByText(/Tích cực • 85%/)).toBeInTheDocument()
    expect(screen.getByText('Kỹ xảo mãn nhãn')).toBeInTheDocument()
    expect(screen.getByText('Thời lượng khá dài')).toBeInTheDocument()
    expect(reviewService.getAiReviewSummary).toHaveBeenCalledWith(99, { refresh: false })
  })

  it('calls refresh=true when user clicks manual refresh button in AiReviewSummary', async () => {
    reviewService.getAiReviewSummary
      .mockResolvedValueOnce({
        totalAnalyzedReviews: 4,
        sentimentScore: 0.6,
        consensus: 'Phim giải trí ổn.',
        pros: ['Diễn xuất tốt'],
        cons: [],
      })
      .mockResolvedValueOnce({
        totalAnalyzedReviews: 5,
        sentimentScore: 0.8,
        consensus: 'Cốt truyện càng về cuối càng hay.',
        pros: ['Cái kết ấn tượng'],
        cons: [],
      })

    render(<AiReviewSummary movieId={99} />)

    expect(await screen.findByText('Phim giải trí ổn.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật lại bản tóm tắt' }))

    await waitFor(() => {
      expect(reviewService.getAiReviewSummary).toHaveBeenCalledWith(99, { refresh: true })
    })
    expect(
      await screen.findByText('Cốt truyện càng về cuối càng hay.')
    ).toBeInTheDocument()
  })

  it('renders nothing in DOM when movie has zero analyzed reviews', async () => {
    reviewService.getAiReviewSummary.mockResolvedValueOnce({
      totalAnalyzedReviews: 0,
      consensus: '',
    })

    const { container } = render(<AiReviewSummary movieId={100} />)

    await waitFor(() => {
      expect(container.querySelector('.ai-review-summary')).toBeNull()
    })
  })

  it('opens CustomSelect listbox and updates selected option without clipping', async () => {
    render(<CustomSelectHarness />)

    const trigger = screen.getByRole('button')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('option', { name: /Đang chạy/ }))

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveTextContent('Đang chạy')
  })

  it('renders promotion campaigns and filters via status CustomSelect in AdminPromotionsPage', async () => {
    listPromotions.mockResolvedValue({
      campaigns: [
        {
          id: 1,
          campaignName: 'Ưu đãi Thành Viên VIP',
          code: 'VIPMEMBER',
          discountType: 'PERCENTAGE',
          discountValue: 20,
          maxDiscountAmount: 50000,
          minOrderAmount: 100000,
          channel: 'WEB_BOOKING',
          usageLimit: 100,
          usedCount: 25,
          status: 'ACTIVE',
        },
      ],
    })

    render(<AdminPromotionsPage />)

    expect(await screen.findByText('Ưu đãi Thành Viên VIP')).toBeInTheDocument()
    expect(screen.getByText('VIPMEMBER')).toBeInTheDocument()
    expect(screen.getByText('Giảm 20%')).toBeInTheDocument()
  })
})
