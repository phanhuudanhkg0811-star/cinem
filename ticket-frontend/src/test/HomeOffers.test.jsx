import { afterEach, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage } from '../pages/customer/HomePage'

vi.mock('gsap', () => ({ default: { registerPlugin: vi.fn() } }))
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }))
vi.mock('../components/layout/Navbar', () => ({ Navbar: () => null }))
vi.mock('../components/layout/Footer', () => ({ Footer: () => null }))
vi.mock('../components/home/HeroSection', () => ({ HeroSection: () => null }))
vi.mock('../components/home/QuickBooking', () => ({ QuickBooking: () => null }))
vi.mock('../components/home/NowShowingRail', () => ({ NowShowingRail: () => null }))
vi.mock('../components/home/ComingSoonList', () => ({ ComingSoonList: () => null }))
vi.mock('../components/home/MembershipSection', () => ({ MembershipSection: () => null }))
vi.mock('../components/common/TrailerModal', () => ({ TrailerModal: () => null }))
vi.mock('../components/common/FnbDrawer', () => ({ FnbDrawer: () => null }))
vi.mock('../components/common/SearchModal', () => ({ SearchModal: () => null }))
vi.mock('../services/promotionService', () => ({
  getLandingPromotions: async () => [{ code: 'CINEMTEST', campaignName: 'Ưu đãi thử', description: 'Thử nghiệm' }]
}))

afterEach(() => {
  vi.unstubAllGlobals()
})

async function copyOffer(clipboard) {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('navigator', { clipboard })
  render(<MemoryRouter><HomePage /></MemoryRouter>)
  await screen.findByText('CINEMTEST')
  fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }))
}

it('shows a success toast only after the clipboard write resolves', async () => {
  const { promise, resolve } = Promise.withResolvers()
  const writeText = vi.fn(() => promise)
  await copyOffer({ writeText })
  expect(writeText).toHaveBeenCalledWith('CINEMTEST')
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
  resolve()
  expect(await screen.findByText('Đã sao chép mã ưu đãi CINEMTEST')).toBeInTheDocument()
})

it.each([undefined, { writeText: vi.fn().mockRejectedValue(new Error('Not allowed')) }])(
  'shows the code for manual entry when the clipboard is unavailable or rejects',
  async (clipboard) => {
    await copyOffer(clipboard)
    expect(await screen.findByText(/Không thể sao chép.*CINEMTEST/)).toBeInTheDocument()
    expect(screen.queryByText(/Đã sao chép/)).not.toBeInTheDocument()
  }
)
