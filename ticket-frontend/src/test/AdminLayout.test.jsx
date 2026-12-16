import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../components/admin/AdminLayout'
import { useAuth } from '../hooks/useAuth'
import { getUser } from '../services/adminSession'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn()
}))

vi.mock('../services/adminSession', () => ({
  getUser: vi.fn()
}))

describe('AdminLayout logout', () => {
  const logout = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    getUser.mockReturnValue({ email: 'admin@cinem.vn', role: 'ROLE_ADMIN' })
    useAuth.mockReturnValue({ logout })
    logout.mockResolvedValue(undefined)
  })

  it('clears the authenticated context and redirects to admin login', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin/dashboard" element={<AdminLayout />}>
            <Route index element={<div>Admin Dashboard</div>} />
          </Route>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Đăng xuất' }))

    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Admin Login Screen')).toBeInTheDocument()
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
  })

  it('redirects even when server logout reports an error', async () => {
    logout.mockRejectedValueOnce(new Error('logout failed'))
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin/dashboard" element={<AdminLayout />}>
            <Route index element={<div>Admin Dashboard</div>} />
          </Route>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Mở menu quản trị' }))
    fireEvent.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Đăng xuất' }))

    expect(await screen.findByText('Admin Login Screen')).toBeInTheDocument()
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
  })
})
