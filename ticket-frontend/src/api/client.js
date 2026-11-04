import axios from 'axios'

// In-Memory storage for Access Token (immune to XSS attacks)
let inMemoryAccessToken = null

export function getAccessToken() {
  return inMemoryAccessToken
}

export function setAccessToken(token) {
  inMemoryAccessToken = token || null
}

export function clearAuthTokens() {
  inMemoryAccessToken = null
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  },
  // Automatically sends and receives HttpOnly cookies with cross-origin & proxied requests
  withCredentials: true,
  timeout: 15000
})

// Request Interceptor: Attach Access Token from in-memory variable
apiClient.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor: Silent Refresh Token via Backend HttpOnly Cookie on 401
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // If 401 Unauthorized and not already retried or login/refresh endpoint
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/v1/auth/login') &&
      !originalRequest.url?.includes('/v1/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return apiClient(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        // Browser automatically passes HttpOnly refreshToken cookie with withCredentials: true
        const response = await apiClient.post('/v1/auth/refresh')
        const tokenPair = response.data?.data

        if (tokenPair?.accessToken) {
          setAccessToken(tokenPair.accessToken)
          originalRequest.headers.Authorization = `Bearer ${tokenPair.accessToken}`

          processQueue(null, tokenPair.accessToken)
          return apiClient(originalRequest)
        } else {
          throw new Error('Cấu trúc token làm mới không hợp lệ')
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null)
        clearAuthTokens()
        window.dispatchEvent(new CustomEvent('cinem:auth_expired'))
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default apiClient;
