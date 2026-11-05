import { apiClient, setAccessToken, clearAuthTokens } from '../api/client'

export const authService = {
  /**
   * Log in with Email and Password
   * Backend sets HttpOnly cookie for refreshToken
   * @param {{ email: string, password: string }} credentials
   */
  async login({ email, password }) {
    const response = await apiClient.post('/v1/auth/login', {
      email: email.trim().toLowerCase(),
      password
    })
    const data = response.data?.data
    if (data?.accessToken) {
      setAccessToken(data.accessToken)
      if (['ROLE_ADMIN', 'ROLE_STAFF'].includes(data.user?.role)) {
        try {
          localStorage.setItem(
            'cinem_admin_session',
            JSON.stringify({
              accessToken: data.accessToken,
              refreshToken: data.refreshToken,
              user: data.user
            })
          )
        } catch {
          // ignore
        }
      }
    }
    return data
  },

  /**
   * Register a new customer account
   * Backend sets HttpOnly cookie for refreshToken
   * @param {Object} memberData
   */
  async register(memberData) {
    const payload = {
      email: memberData.email?.trim().toLowerCase(),
      password: memberData.password,
      fullName: memberData.fullName?.trim(),
      phoneNumber: memberData.phoneNumber ? memberData.phoneNumber.trim() : null,
      dateOfBirth: memberData.dateOfBirth || null,
      gender: memberData.gender || null,
      preferredCinemaId: memberData.preferredCinemaId ? Number(memberData.preferredCinemaId) : null
    }

    const response = await apiClient.post('/v1/auth/register', payload)
    const data = response.data?.data
    if (data?.accessToken) {
      setAccessToken(data.accessToken)
      if (['ROLE_ADMIN', 'ROLE_STAFF'].includes(data.user?.role)) {
        try {
          localStorage.setItem(
            'cinem_admin_session',
            JSON.stringify({
              accessToken: data.accessToken,
              refreshToken: data.refreshToken,
              user: data.user
            })
          )
        } catch {
          // ignore
        }
      }
    }
    return data
  },

  /**
   * Log in or register using Google OpenID Connect ID Token
   * Backend sets HttpOnly cookie for refreshToken
   * @param {string} idToken
   */
  async loginWithGoogle(idToken) {
    const response = await apiClient.post('/v1/auth/google', { idToken })
    const data = response.data?.data
    if (data?.accessToken) {
      setAccessToken(data.accessToken)
      if (['ROLE_ADMIN', 'ROLE_STAFF'].includes(data.user?.role)) {
        try {
          localStorage.setItem(
            'cinem_admin_session',
            JSON.stringify({
              accessToken: data.accessToken,
              refreshToken: data.refreshToken,
              user: data.user
            })
          )
        } catch {
          // ignore
        }
      }
    }
    return data
  },

  /**
   * Fetch current authenticated user profile
   */
  async getCurrentUser() {
    const response = await apiClient.get('/v1/auth/me')
    return response.data?.data
  },

  /**
   * Update current user profile
   * @param {Object} profileData
   */
  async updateProfile(profileData) {
    const response = await apiClient.put('/v1/auth/me', profileData)
    return response.data?.data
  },

  /**
   * Refresh Access Token using the HttpOnly refreshToken cookie
   */
  async refreshToken() {
    const response = await apiClient.post('/v1/auth/refresh')
    const data = response.data?.data
    if (data?.accessToken) {
      setAccessToken(data.accessToken)
      if (['ROLE_ADMIN', 'ROLE_STAFF'].includes(data.user?.role)) {
        try {
          localStorage.setItem(
            'cinem_admin_session',
            JSON.stringify({
              accessToken: data.accessToken,
              refreshToken: data.refreshToken,
              user: data.user
            })
          )
        } catch {
          // ignore
        }
      }
    }
    return data
  },

  /**
   * Log out: Invalidate token on server (clears HttpOnly cookie) and clear in-memory tokens
   */
  async logout() {
    try {
      await apiClient.post('/v1/auth/logout')
    } catch (err) {
      console.warn('Lỗi khi gọi logout server, tiếp tục xóa client:', err)
    } finally {
      clearAuthTokens()
      try {
        localStorage.removeItem('cinem_admin_session')
      } catch {
        // ignore
      }
    }
  }
}
