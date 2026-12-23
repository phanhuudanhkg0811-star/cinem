import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { paymentService } from '../../services/paymentService'
import { ticketingService } from '../../services/ticketingService'
import '../../styles/payment.css'

export default function PaymentCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [status, setStatus] = useState('verifying') // 'verifying' | 'success' | 'failed' | 'unknown'
  const [result, setResult] = useState(null)
  const [booking, setBooking] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function handleCallback() {
      // Check for VNPAY callback parameters
      if (searchParams.has('vnp_ResponseCode') || searchParams.has('vnp_TxnRef')) {
        try {
          const res = await paymentService.verifyCallback(searchParams)
          if (!isMounted) return

          setResult(res)
          if (res.booking) {
            setBooking(res.booking)
          }

          if (res.success) {
            setStatus('success')
            window.dispatchEvent(new Event('cinem:loyalty_updated'))
          } else {
            setStatus('failed')
            setErrorMessage(res.message || 'Giao dịch không thành công hoặc đã bị hủy.')
          }
        } catch {
          if (!isMounted) return
          setStatus('unknown')
          setResult({ orderCode: searchParams.get('vnp_TxnRef') })
          setErrorMessage('Chưa tải được trạng thái giao dịch. Hãy tra cứu đơn trước khi đặt lại.')
        }
        return
      }

      // Check for Mock Fallback parameters
      const mockSuccess = searchParams.get('mockSuccess')
      const orderCode = searchParams.get('orderCode')
      const channelParam = searchParams.get('channel') || 'MOCK_FALLBACK'
      const channelLabel = channelParam === 'VIETQR'
        ? 'VietQR Sandbox'
        : channelParam === 'MOMO'
          ? 'Ví MoMo Sandbox'
          : 'Mock Fallback Sandbox'

      if (mockSuccess === 'true' && orderCode) {
        const stateBooking = location.state?.booking || null
        if (stateBooking?.orderCode === orderCode && stateBooking.status === 'PAID') {
          setBooking(stateBooking)
          setResult({
            orderCode,
            success: true,
            paymentChannel: channelLabel,
            amount: stateBooking?.totalAmount || 0,
            transactionId: location.state?.result?.transactionId || `${channelParam}-SANDBOX`
          })
          setStatus('success')
          window.dispatchEvent(new Event('cinem:loyalty_updated'))
          return
        }

        try {
          const bookingData = await ticketingService.getBookingByCode(orderCode)
          if (!isMounted) return
          if (bookingData?.status !== 'PAID') {
            const failed = ['PAYMENT_FAILED', 'CANCELLED'].includes(bookingData?.status)
            setResult({ orderCode })
            setStatus(failed ? 'failed' : 'unknown')
            setErrorMessage(failed ? 'Đơn đã hủy hoặc thanh toán không thành công.' : 'Đơn chưa được xác nhận thanh toán.')
            return
          }
          setBooking(bookingData)
          setResult({
            orderCode,
            success: true,
            paymentChannel: channelLabel,
            amount: bookingData.totalAmount || 0,
            transactionId: `${channelParam}-SANDBOX`
          })
          setStatus('success')
          window.dispatchEvent(new Event('cinem:loyalty_updated'))
        } catch {
          if (!isMounted) return
          setResult({ orderCode })
          setStatus('unknown')
          setErrorMessage('Chưa tải được trạng thái đơn. Khách vãng lai có thể tra cứu bằng mã đơn và thông tin liên hệ đã nhập.')
        }
        return
      }

      if (mockSuccess === 'false') {
        if (!isMounted) return
        setStatus('failed')
        setResult({ orderCode })
        setErrorMessage(searchParams.get('msg') || 'Khách hàng đã hủy giao dịch trên cổng thanh toán (Simulate 24).')
        return
      }

      // Unknown or empty parameters
      if (!isMounted) return
      setStatus('failed')
      setErrorMessage('Không tìm thấy tham số kết quả giao dịch thanh toán hợp lệ.')
    }

    handleCallback()

    return () => {
      isMounted = false
    }
  }, [searchParams, location.state])

  const vnd = (val) => new Intl.NumberFormat('vi-VN').format(val || 0) + ' đ'

  return (
    <div className="payment-shell">
      {/* Top Header */}
      <header className="payment-header">
        <div className="payment-brand">
          <Link to="/" className="payment-brand-link">
            <span className="logo-mark" aria-hidden="true" />
            <span>Cinem</span>
          </Link>
          <span className="payment-header-sub">&bull; Kết quả thanh toán</span>
        </div>
        <Link to="/" className="payment-header-home">
          Trang chủ
        </Link>
      </header>

      {/* Main Content */}
      <main className="payment-main">
        <div className="payment-card payment-card--wide">
          {/* 1. STATE: VERIFYING */}
          {status === 'verifying' && (
            <div className="payment-verifying">
              <div className="payment-spinner" aria-hidden="true" />
              <h2 className="payment-title">Đang xác thực kết quả thanh toán</h2>
              <p className="payment-subtitle" style={{ marginTop: 8 }}>
                Hệ thống đang kiểm tra chữ ký số HMAC và trạng thái giao dịch từ cổng thanh toán...
              </p>
            </div>
          )}

          {/* 2. STATE: SUCCESS */}
          {status === 'success' && (
            <div>
              <div className="payment-banner payment-banner--success">
                <div className="payment-status-circle payment-status-circle--success" aria-hidden="true">
                  <Icon name="check" />
                </div>
                <h2 className="payment-title--lg">Thanh toán thành công!</h2>
                <p className="payment-subtitle">
                  Giao dịch đã được ghi nhận. Bạn có thể xem vé điện tử bên dưới hoặc tra cứu lại bằng mã đơn.
                </p>
              </div>

              <div className="payment-body">
                <div className="payment-receipt">
                  <div className="payment-receipt-label">MÃ ĐẶT VÉ CINEM</div>
                  <div className="payment-receipt-code">
                    {result?.orderCode || booking?.orderCode}
                  </div>

                  <div className="payment-receipt-grid">
                    <div>
                      <div className="payment-receipt-k">Số tiền thanh toán:</div>
                      <div className="payment-receipt-v--gold">
                        {vnd(result?.amount || booking?.totalAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="payment-receipt-k">Cổng thanh toán:</div>
                      <div className="payment-receipt-v">
                        {result?.paymentChannel || 'VNPAY Sandbox'}
                      </div>
                    </div>
                    {result?.transactionId && (
                      <div>
                        <div className="payment-receipt-k">Mã giao dịch:</div>
                        <div className="payment-receipt-v payment-receipt-v--mono">
                          {result.transactionId}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="payment-receipt-k">Trạng thái đơn:</div>
                      <div className="payment-receipt-v--paid">ĐÃ THANH TOÁN (PAID)</div>
                    </div>
                  </div>

                  {booking && (
                    <div className="payment-booking-meta">
                      <div>Phim: <strong>{booking.movieTitle}</strong></div>
                      <div className="payment-booking-meta-muted">
                        Phòng: <strong>{booking.roomName}</strong> &bull; Suất:{' '}
                        <strong>
                          {(booking.startTime || booking.showtimeStart)
                            ? new Date(booking.startTime || booking.showtimeStart).toLocaleString('vi-VN')
                            : 'Chưa có giờ chiếu'}
                        </strong>
                      </div>
                      {booking.tickets && booking.tickets.length > 0 && (
                        <div>
                          Ghế đã chọn: <strong>{booking.tickets.map((t) => t.seatCode).join(', ')}</strong>
                        </div>
                      )}
                      {booking.fnbItems && booking.fnbItems.length > 0 && (
                        <div className="payment-booking-meta-fnb">
                          Bắp nước: {booking.fnbItems.map((i) => `${i.itemName} (×${i.quantity})`).join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Tickets Stubs Recap */}
                {booking?.tickets && booking.tickets.length > 0 && (
                  <div>
                    <div className="payment-tickets-head">
                      Danh sách vé điện tử ({booking.tickets.length} vé)
                    </div>
                    <div className="payment-tickets-list">
                      {booking.tickets.map((t, idx) => (
                        <div
                          key={t.ticketCode || t.ticketUuid || t.seatCode || idx}
                          className="payment-ticket-row"
                        >
                          <div>
                            <span className="payment-ticket-seat">Ghế {t.seatCode}</span>
                            <span className="payment-ticket-type">{t.seatType || 'STANDARD'}</span>
                            <div className="payment-ticket-code">Mã vé: {t.ticketCode}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="payment-ticket-price">{vnd(t.unitPrice)}</div>
                            <span className="payment-ticket-valid">Hợp lệ</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="payment-actions payment-actions--row">
                  <button
                    type="button"
                    className="payment-btn payment-btn-gold"
                    onClick={() => navigate('/my-tickets')}
                  >
                    Xem vé của tôi
                  </button>

                  <button
                    type="button"
                    className="payment-btn payment-btn-secondary"
                    onClick={() => window.print()}
                  >
                    In vé
                  </button>

                  <button
                    type="button"
                    className="payment-btn payment-btn-ghost"
                    onClick={() => navigate('/')}
                  >
                    Trang chủ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. STATE: UNKNOWN */}
          {status === 'unknown' && (
            <div role="status">
              <div className="payment-banner payment-banner--warn">
                <div className="payment-status-circle payment-status-circle--warn" aria-hidden="true">
                  <Icon name="clock" />
                </div>
                <h2 className="payment-title--lg">Chưa xác nhận được thanh toán</h2>
                <p className="payment-subtitle">{errorMessage}</p>
              </div>
              <div className="payment-body">
                {result?.orderCode && (
                  <div className="payment-summary">
                    <div className="payment-summary-row" style={{ marginBottom: 0 }}>
                      <span className="payment-summary-label">Mã đơn hàng:</span>
                      <strong className="payment-summary-code">{result.orderCode}</strong>
                    </div>
                  </div>
                )}
                <div className="payment-actions payment-actions--row">
                  <Link to="/my-tickets" className="payment-btn payment-btn-gold">
                    Tra cứu trạng thái đơn
                  </Link>
                  <button
                    type="button"
                    className="payment-btn payment-btn-secondary"
                    onClick={() => navigate('/')}
                  >
                    Trang chủ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. STATE: FAILED */}
          {status === 'failed' && (
            <div>
              <div className="payment-banner payment-banner--danger">
                <div className="payment-status-circle payment-status-circle--danger" aria-hidden="true">
                  <Icon name="x" />
                </div>
                <h2 className="payment-title--lg">Giao dịch không thành công</h2>
                <p className="payment-subtitle">
                  Thanh toán chưa hoàn tất hoặc khách hàng đã hủy phiên giao dịch.
                </p>
              </div>

              <div className="payment-body">
                <div className="payment-alert">
                  <strong>Lý do:</strong> {errorMessage || 'Giao dịch bị từ chối hoặc hết thời gian thanh toán.'}
                  {result?.orderCode && (
                    <div style={{ marginTop: 8, fontSize: 12, color: 'var(--muted)' }}>
                      Mã đơn hàng liên quan:{' '}
                      <span className="payment-summary-code" style={{ fontSize: 12 }}>
                        {result.orderCode}
                      </span>
                    </div>
                  )}
                </div>

                <div className="payment-actions payment-actions--row">
                  <button
                    type="button"
                    className="payment-btn payment-btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => navigate('/')}
                  >
                    Về trang chủ
                  </button>

                  <button
                    type="button"
                    className="payment-btn payment-btn-gold"
                    onClick={() => navigate('/movies')}
                  >
                    Chọn suất chiếu khác
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
