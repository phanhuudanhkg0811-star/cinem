import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { CustomerRoute } from '../routes/CustomerRoute'
import { useAuth } from '../hooks/useAuth'
import { apiClient } from '../api/client'
import { loyaltyService } from '../services/loyaltyService'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('UC10 / Defect B016 - CustomerRoute & loyaltyService auth enforcement', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('waits while AuthContext restores session instead of redirecting prematurely', () => {
    useAuth.mockReturnValue({ user: null, isLoading: true })

    render(
      <MemoryRouter initialEntries={['/member']}>
        <Routes>
          <Route element={<CustomerRoute />}>
            <Route path="/member" element={<div>Member Profile Content</div>} />
          </Route>
          <Route path="/auth/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByRole('status')).toHaveTextContent('Đang kiểm tra phiên đăng nhập...')
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
    expect(screen.queryByText('Member Profile Content')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated visitor from /member to /auth/login', () => {
    useAuth.mockReturnValue({ user: null, isLoading: false })

    render(
      <MemoryRouter initialEntries={['/member']}>
        <Routes>
          <Route element={<CustomerRoute />}>
            <Route path="/member" element={<div>Member Profile Content</div>} />
          </Route>
          <Route path="/auth/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Member Profile Content')).not.toBeInTheDocument()
  })

  it('allows authenticated user to access /member', () => {
    useAuth.mockReturnValue({
      user: { id: 4, fullName: 'Phan Hữu Danh', role: 'ROLE_CUSTOMER' },
      isLoading: false,
    })

    render(
      <MemoryRouter initialEntries={['/member']}>
        <Routes>
          <Route element={<CustomerRoute />}>
            <Route path="/member" element={<div>Member Profile Content</div>} />
          </Route>
          <Route path="/auth/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Member Profile Content')).toBeInTheDocument()
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
  })

  it('rethrows HTTP 401 in loyaltyService.getMyProfile instead of returning mock Gold profile', async () => {
    const unauthorized = Object.assign(new Error('Request failed with status code 401'), {
      response: { status: 401, data: { success: false, message: 'Unauthorized' } },
    })
    apiClient.get.mockRejectedValueOnce(unauthorized)

    await expect(loyaltyService.getMyProfile()).rejects.toBe(unauthorized)
    expect(apiClient.get).toHaveBeenCalledWith('/v1/loyalty/me')
  })

  it('rethrows HTTP 401/400 in loyaltyService.redeemReward instead of fabricating a voucher', async () => {
    const unauthorized = Object.assign(new Error('Request failed with status code 401'), {
      response: { status: 401, data: { success: false, message: 'Unauthorized' } },
    })
    apiClient.post.mockRejectedValueOnce(unauthorized)

    await expect(loyaltyService.redeemReward('VOUCHER_20K')).rejects.toBe(unauthorized)
    expect(apiClient.post).toHaveBeenCalledWith('/v1/loyalty/redeem', { rewardId: 'VOUCHER_20K' })
  })
})
