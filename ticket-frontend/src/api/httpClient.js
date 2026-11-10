import axios from 'axios'

const NETWORK_ERROR_MESSAGE = 'Không thể kết nối tới máy chủ. Vui lòng thử lại sau.'

// Admin session wiring is injected by adminSession.js, which keeps this module free of import cycles.
let tokenProvider = () => null
let unauthorizedHandler = () => {}

export function configureHttpClient({ getToken, onUnauthorized }) {
  if (getToken) tokenProvider = getToken
  if (onUnauthorized) unauthorizedHandler = onUnauthorized
}

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: { Accept: 'application/json' }
})

httpClient.interceptors.request.use((config) => {
  const token = tokenProvider()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

httpClient.interceptors.response.use(
  // ApiResponse<T> -> T
  (response) => response.data?.data,
  (error) => {
    const response = error.response
    const body = response?.data
    const wrapped = new Error(
      body?.message ||
        (response && response.status < 502 ? 'Đã xảy ra lỗi. Vui lòng thử lại.' : NETWORK_ERROR_MESSAGE)
    )
    wrapped.status = response?.status ?? 0
    // On 400 validation errors `data` is a map of field name -> message.
    wrapped.data = body?.data ?? null
    if (response?.status === 401 && error.config?.headers?.Authorization) {
      unauthorizedHandler()
    }
    return Promise.reject(wrapped)
  }
)
