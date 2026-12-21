import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MembershipSection } from '../components/home/MembershipSection'
import { LoginPage } from '../pages/auth/LoginPage'
import { useAuth } from '../hooks/useAuth'
import { STAFF_HOME } from '../utils/staff'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../components/common/GoogleAuthButton', () => ({
  GoogleAuthButton: ({ onCredential }) => <button onClick={() => onCredential('test')}>Google</button>
}))

describe('Home membership card', () => {
  it('uses the latest loyalty tier and balance instead of stale top-level fields', () => {
    useAuth.mockReturnValue({
      user: { loyalty: { tier: 'Gold', points: 250 }, membershipTier: 'SILVER', currentPoints: 0 }
    })
    render(<MemoryRouter><MembershipSection /></MemoryRouter>)
    expect(screen.getByText('GOLD • 250 PTS')).toBeInTheDocument()
    expect(screen.getByText('Từ 150 điểm')).toBeInTheDocument()
    expect(screen.getByText('Từ 500 điểm')).toBeInTheDocument()
    expect(screen.queryByText(/7%|10%|trong năm/)).not.toBeInTheDocument()
  })

  it('preserves a zero balance from loyalty and falls back when loyalty is absent', () => {
    useAuth.mockReturnValue({ user: { loyalty: { points: 0 }, membershipTier: 'GOLD', currentPoints: 120 } })
    const view = render(<MemoryRouter><MembershipSection /></MemoryRouter>)
    expect(screen.getByText('GOLD • 0 PTS')).toBeInTheDocument()
    useAuth.mockReturnValue({ user: { membershipTier: 'PLATINUM', currentPoints: 600 } })
    view.rerender(<MemoryRouter><MembershipSection /></MemoryRouter>)
    expect(screen.getByText('PLATINUM • 600 PTS')).toBeInTheDocument()
  })
})

function Destination() {
  const { pathname, search, hash } = useLocation()
  return <p>Destination: {pathname}{search}{hash}</p>
}

describe('Login return path', () => {
  it.each([
    ['email', 'ROLE_CUSTOMER', '/member', '/member'],
    ['Google', 'ROLE_CUSTOMER', '/member?tab=points#history', '/member?tab=points#history'],
    ['email', 'ROLE_STAFF', '/member', STAFF_HOME],
    ['Google', 'ROLE_STAFF', '/member', STAFF_HOME],
    ['email', 'ROLE_CUSTOMER', '/auth/register', '/'],
    ['Google', 'ROLE_CUSTOMER', '//example.invalid', '/'],
    ['email', 'ROLE_CUSTOMER', { pathname: '/member' }, '/']
  ])('routes %s for %s with from=%j to %s', async (provider, role, from, expected) => {
    const login = vi.fn().mockResolvedValue({ role })
    useAuth.mockReturnValue({ login, loginWithGoogle: login })
    render(
      <MemoryRouter initialEntries={[{ pathname: '/auth/login', state: { from } }]}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="*" element={<Destination />} />
        </Routes>
      </MemoryRouter>
    )
    if (provider === 'Google') {
      fireEvent.click(screen.getByRole('button', { name: 'Google' }))
    } else {
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'fixture@example.invalid' } })
      fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: 'test' } })
      fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))
    }
    expect(await screen.findByText(`Destination: ${expected}`)).toBeInTheDocument()
  })
})
