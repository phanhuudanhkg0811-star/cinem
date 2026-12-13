const INVALID_EMAIL = 'Email không đúng định dạng.'
const CONNECTION_ERROR = 'Không thể kết nối đến Cinem. Vui lòng kiểm tra kết nối và thử lại.'
const SERVICE_ERROR = 'Cinem đang gặp sự cố. Vui lòng thử lại sau.'

export function isAuthEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function authErrorMessage(error, fallback, { showApiMessage = true } = {}) {
  const status = error?.response?.status
  const data = error?.response?.data
  if (status === 400 && typeof data?.data?.email === 'string') return INVALID_EMAIL
  if (status >= 500) return SERVICE_ERROR

  // Display only messages from Cinem's documented client-error response envelope.
  // Transport errors (Axios, timeouts, unexpected HTML, etc.) are not user copy.
  if (showApiMessage && status >= 400 && status < 500 && data?.success === false && typeof data.message === 'string' && data.message.trim()) {
    return data.message
  }
  if (error?.isAxiosError && !error.response) return CONNECTION_ERROR
  return fallback
}
