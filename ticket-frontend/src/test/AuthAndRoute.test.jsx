import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LoginPage } from '../pages/auth/LoginPage'
import { AdminRoute } from '../routes/AdminRoute'
import { useAuth } from '../hooks/useAuth'
import { getToken, getUser } from '../services/adminSession'
import { getAccessToken } from '../api/client'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/adminSession', () => ({
  getToken: vi.fn(),
  getUser: vi.fn(),
}))

vi.mock('../api/client', () => ({
  getAccessToken: vi.fn(),
}))

describe('UC01 - LoginPage and AdminRoute UI', () => {
  const mockLogin = vi.fn()
  const mockLoginWithGoogle = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    useAuth.mockReturnValue({
      user: null,
      login: mockLogin,
      loginWithGoogle: mockLoginWithGoogle,
    })
    getToken.mockReturnValue(null)
    getUser.mockReturnValue(null)
    getAccessToken.mockReturnValue(null)
  })

  it('shows validation message when submitting empty email and password', async () => {
    render(
      <MemoryRouter initialEntries={['/auth/login']}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))

    expect(
      await screen.findByText('Vui lòng nhập đầy đủ email và mật khẩu.')
    ).toBeInTheDocument()
    expect(mockLogin).not.toHaveBeenCalled()
  })

  it('navigates customer to home page after successful login', async () => {
    mockLogin.mockResolvedValueOnce({
      id: 10,
      email: 'customer@cinem.vn',
      role: 'ROLE_CUSTOMER',
    })

    render(
      <MemoryRouter initialEntries={['/auth/login']}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/" element={<div>Trang chủ Cinem</div>} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'customer@cinem.vn' },
    })
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), {
      target: { value: 'Secret123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('customer@cinem.vn', 'Secret123!')
    })
    expect(await screen.findByText('Trang chủ Cinem')).toBeInTheDocument()
  })

  it('displays server error message when credentials are invalid', async () => {
    mockLogin.mockRejectedValueOnce({
      response: { data: { message: 'Email hoặc mật khẩu không chính xác.' } },
    })

    render(
      <MemoryRouter initialEntries={['/auth/login']}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'wrong@cinem.vn' },
    })
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), {
      target: { value: 'wrongpass' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))

    expect(
      await screen.findByText('Email hoặc mật khẩu không chính xác.')
    ).toBeInTheDocument()
  })

  it('redirects non-admin customer away from AdminRoute to admin login', () => {
    useAuth.mockReturnValue({
      user: { id: 2, email: 'user@cinem.vn', role: 'ROLE_CUSTOMER' },
      login: mockLogin,
      loginWithGoogle: mockLoginWithGoogle,
    })
    getAccessToken.mockReturnValue('customer-jwt-token')

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
          </Route>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Admin Login Screen')).toBeInTheDocument()
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument()
  })

  it('renders protected child route when session belongs to ROLE_ADMIN', () => {
    getToken.mockReturnValue('admin-jwt-token')
    getUser.mockReturnValue({ id: 1, email: 'admin@cinem.vn', role: 'ROLE_ADMIN' })

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin/dashboard" element={<div>Admin Dashboard</div>} />
          </Route>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
  })
})
