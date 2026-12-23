import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { paymentService } from '../../services/paymentService'
import '../../styles/payment.css'

export default function MockPaymentPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const orderCode = searchParams.get('orderCode') || ''
  const amountStr = searchParams.get('amount') || '0'
  const amount = parseInt(amountStr, 10) || 0
  const channel = searchParams.get('channel') || 'MOCK_FALLBACK'

  const channelTitle = channel === 'VIETQR'
    ? 'VietQR Sandbox (Ngân hàng 24/7)'
    : channel === 'MOMO'
      ? 'Ví MoMo Sandbox'
      : 'Mock Fallback Sandbox'

  const [isLoading, setIsLoading] = useState(false)
  const [countdown, setCountdown] = useState(900) // 15 mins
  const [errorMsg, setErrorMsg] = useState('')
  const [needsStatusCheck, setNeedsStatusCheck] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatPrice = (val) => new Intl.NumberFormat('vi-VN').format(val) + ' đ'

  const formatCountdown = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleSimulatePayment = async (isSuccess) => {
    if (!orderCode) {
      setErrorMsg('Không tìm thấy mã đơn hàng hợp lệ.')
      return
    }

    if (needsStatusCheck || countdown === 0) return
    setIsLoading(true)
    setErrorMsg('')

    try {
      const result = await paymentService.mockComplete(orderCode, isSuccess, channel)
      if (result.success) {
        navigate(`/payment/callback?orderCode=${encodeURIComponent(orderCode)}&mockSuccess=true&channel=${encodeURIComponent(channel)}`, {
          state: { booking: result.booking || null, result }
        })
      } else {
        navigate(`/payment/callback?orderCode=${encodeURIComponent(orderCode)}&mockSuccess=false&channel=${encodeURIComponent(channel)}&msg=${encodeURIComponent(result.message || 'Giao dịch bị hủy.')}`)
      }
    } catch (err) {
      const code = err.response?.status
      if (!code || code >= 500 || code === 409) {
        setNeedsStatusCheck(true)
        setErrorMsg('Chưa xác nhận được trạng thái thanh toán. Hãy tra cứu đơn trước khi đặt lại.')
      } else {
        setErrorMsg('Không thể xác nhận giao dịch này. Vui lòng kiểm tra mã đơn hoặc liên hệ hỗ trợ.')
      }
      setIsLoading(false)
    }
  }

  return (
    <div className="payment-shell">
      {/* Top Navbar */}
      <header className="payment-header">
        <div className="payment-brand">
          <Link to="/" className="payment-brand-link">
            <span className="logo-mark" aria-hidden="true" />
            <span>Cinem</span>
          </Link>
          <span className="payment-sandbox-badge">
            <Icon name="shield-check" style={{ width: 13, height: 13 }} />
            <span>Payment Gateway Sandbox</span>
          </span>
        </div>

        <div className="payment-header-sub">
          Môi trường mô phỏng thanh toán đồ án
        </div>
      </header>

      {/* Main Sandbox Checkout Area */}
      <main className="payment-main">
        <div className="payment-card">
          {/* Card Top Banner */}
          <div className="payment-banner payment-banner--gold">
            <div className="payment-banner-row">
              <div>
                <div className="payment-eyebrow">{channelTitle}</div>
                <h2 className="payment-title">Xác nhận giao dịch thử nghiệm</h2>
              </div>

              <div className="payment-timer">
                <div className="payment-timer-label">Hết hạn sau</div>
                <div className={`payment-timer-value ${countdown < 120 ? 'payment-timer-value--danger' : ''}`}>
                  <Icon name="clock" style={{ width: 14, height: 14 }} />
                  <span>{formatCountdown(countdown)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="payment-body">
            {errorMsg && (
              <div className="payment-alert">
                <div role="alert">{errorMsg}</div>
                {needsStatusCheck && (
                  <div className="payment-alert-action">
                    <Link to="/my-tickets" className="btn btn-ghost btn-sm">
                      Tra cứu trạng thái đơn
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="payment-summary">
              <div className="payment-summary-row">
                <span className="payment-summary-label">Mã đơn hàng:</span>
                <span className="payment-summary-code">{orderCode || 'N/A'}</span>
              </div>
              <div className="payment-summary-row">
                <span className="payment-summary-label">Cổng thanh toán:</span>
                <span className="payment-summary-channel">{channelTitle}</span>
              </div>
              <div className="payment-summary-row">
                <span className="payment-summary-label">Trạng thái:</span>
                <span className="payment-status-pill">
                  <span className="payment-status-dot" aria-hidden="true" />
                  <span>Đang chờ khách thanh toán</span>
                </span>
              </div>
              <div className="payment-summary-total">
                <span className="payment-summary-total-label">Số tiền cần thanh toán:</span>
                <span className="payment-summary-total-amount">{formatPrice(amount)}</span>
              </div>
            </div>

            <div className="payment-note">
              <Icon name="shield-check" className="ico payment-note-ico" />
              <div>
                <strong>Lưu ý kiểm thử (UCS 4.2.2.3):</strong> Trang này mô phỏng giao thức thanh toán tức thời không phụ thuộc kết nối internet đến cổng ngoài, đảm bảo buổi thuyết trình / demo không bị gián đoạn.
              </div>
            </div>

            {/* Action Buttons */}
            <div className="payment-actions">
              <button
                type="button"
                className="payment-btn payment-btn-confirm"
                disabled={isLoading || needsStatusCheck || countdown === 0}
                onClick={() => handleSimulatePayment(true)}
              >
                <Icon name="check" />
                <span>{isLoading ? 'Đang xử lý...' : 'Xác nhận thanh toán thành công (Simulate 00)'}</span>
              </button>

              <button
                type="button"
                className="payment-btn payment-btn-cancel"
                disabled={isLoading || needsStatusCheck || countdown === 0}
                onClick={() => handleSimulatePayment(false)}
              >
                <Icon name="x" />
                <span>Hủy giao dịch (Simulate 24)</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
