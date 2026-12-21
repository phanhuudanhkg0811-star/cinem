import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { GoogleAuthButton } from '../components/common/GoogleAuthButton'
import { clearStoredAdminSession, readAdminSession, writeAdminSession } from '../services/adminSessionStorage'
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
    sessionStorage.clear()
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
      expect(mockLogin).toHaveBeenCalledWith('customer@cinem.vn', 'Secret123!', false)
    })
    expect(await screen.findByText('Trang chủ Cinem')).toBeInTheDocument()
  })

  it('displays server error message when credentials are invalid', async () => {
    mockLogin.mockRejectedValueOnce({
      response: { status: 401, data: { success: false, message: 'Email hoặc mật khẩu không chính xác.' } },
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

  it('validates a malformed email before calling login', async () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad-address' } })
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email không đúng định dạng.')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(mockLogin).not.toHaveBeenCalled()
  })

  it('forwards the checked remember-me choice and never displays transport error copy', async () => {
    mockLogin.mockRejectedValueOnce({ isAxiosError: true, message: 'Network Error' })
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'customer@cinem.vn' } })
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: 'password123' } })
    const remember = screen.getByRole('checkbox', { name: 'Ghi nhớ đăng nhập' })
    expect(remember).not.toBeChecked()
    fireEvent.click(remember)
    fireEvent.click(screen.getByRole('button', { name: 'Đăng Nhập' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể kết nối đến Cinem.')
    expect(mockLogin).toHaveBeenCalledWith('customer@cinem.vn', 'password123', true)
    expect(screen.queryByText('Network Error')).not.toBeInTheDocument()
  })

  it('does not promise a reset email that the application cannot send', () => {
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>)
    expect(screen.getByText(/Không có email nào được gửi/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/Đã gửi hướng dẫn/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Quay lại đăng nhập' })).toHaveAttribute('href', '/auth/login')
  })

  it('does not expose a dead Google button when no client ID is configured', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    try {
      render(<MemoryRouter><LoginPage /></MemoryRouter>)
      expect(screen.queryByRole('button', { name: /Google/ })).not.toBeInTheDocument()
      expect(screen.getByText(/Hiện chưa thể dùng Google/)).toBeInTheDocument()
      expect(document.getElementById('cinem-google-identity')).toBeNull()
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('renders the configured Google SDK action rather than an invisible fake overlay', async () => {
    const onCredential = vi.fn()
    const initialize = vi.fn()
    const renderButton = vi.fn((node) => {
      const button = document.createElement('button')
      button.textContent = 'Google SDK Sign-in'
      node.appendChild(button)
    })
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test.apps.googleusercontent.com')
    vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } })
    const rectangle = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 330 })
    let ui
    try {
      ui = render(<GoogleAuthButton onCredential={onCredential} />)
      expect(await screen.findByRole('button', { name: 'Google SDK Sign-in' })).toBeVisible()
      expect(renderButton.mock.calls[0][1]).toMatchObject({ width: 330, text: 'continue_with' })
      initialize.mock.calls[0][0].callback({ credential: 'example-response' })
      expect(onCredential).toHaveBeenCalledWith('example-response')
    } finally {
      ui?.unmount()
      rectangle.mockRestore()
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
    }
  })

  it('does not put an unchecked admin session in persistent storage', () => {
    const user = { id: 1, role: 'ROLE_ADMIN' }
    writeAdminSession({ user, accessToken: 'first', refreshToken: 'opaque-old' })
    writeAdminSession({ user, accessToken: 'second', refreshToken: 'opaque-new' }, false)
    expect(localStorage.getItem('cinem_admin_session')).toBeNull()
    expect(readAdminSession()).toEqual({ user, accessToken: 'second' })
    expect(sessionStorage.getItem('cinem_admin_session')).not.toContain('opaque-new')
    clearStoredAdminSession()
    expect(readAdminSession()).toBeNull()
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
