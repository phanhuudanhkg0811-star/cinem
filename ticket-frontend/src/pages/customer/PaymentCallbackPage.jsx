import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { paymentService } from '../../services/paymentService'
import { ticketingService } from '../../services/ticketingService'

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
      const channelLabel = channelParam === 'VIETQR' ? 'VietQR Sandbox' : channelParam === 'MOMO' ? 'Ví MoMo Sandbox' : 'Mock Fallback Sandbox'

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
    <div style={{ minHeight: '100vh', background: 'var(--bg, #0f1015)', color: 'var(--text, #f0f0f5)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Header */}
      <header style={{
        height: 64,
        borderBottom: '1px solid var(--line, rgba(255,255,255,0.08))',
        background: 'rgba(15, 16, 21, 0.85)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px'
      }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '0.1em', color: 'var(--gold, #e5a93c)' }}>
            CINEM
          </span>
          <span style={{ fontSize: 13, color: 'var(--muted, #8b8d99)' }}>&bull; Kết quả thanh toán</span>
        </Link>
        <Link to="/" style={{ color: 'var(--gold, #e5a93c)', fontSize: 13, textDecoration: 'none', fontWeight: 600 }}>
          Trang chủ
        </Link>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
        <div style={{
          width: '100%',
          maxWidth: 580,
          background: 'var(--card-bg, #181920)',
          border: '1px solid var(--line, rgba(255,255,255,0.1))',
          borderRadius: 20,
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          textAlign: 'center'
        }}>

          {/* 1. STATE: VERIFYING */}
          {status === 'verifying' && (
            <div style={{ padding: '60px 24px' }}>
              <div style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                border: '3px solid rgba(229, 169, 60, 0.2)',
                borderTopColor: 'var(--gold, #e5a93c)',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 24px'
              }} />
              <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Đang xác thực kết quả thanh toán</h2>
              <p style={{ color: 'var(--muted, #8b8d99)', fontSize: 14 }}>
                Hệ thống đang kiểm tra chữ ký số HMAC và trạng thái giao dịch từ cổng thanh toán...
              </p>
              <style>{`
                @keyframes spin {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
              `}</style>
            </div>
          )}

          {/* 2. STATE: SUCCESS */}
          {status === 'success' && (
            <div>
              {/* Header Banner */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.1) 100%)',
                padding: '32px 24px',
                borderBottom: '1px solid var(--line, rgba(255,255,255,0.08))'
              }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#10b981',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 32,
                  marginBottom: 16
                }}>
                  ✓
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 6px', color: '#fff' }}>
                  Thanh toán thành công!
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, margin: 0 }}>
                  Giao dịch đã được ghi nhận. Bạn có thể xem vé điện tử bên dưới hoặc tra cứu lại bằng mã đơn.
                </p>
              </div>

              {/* Order Recap */}
              <div style={{ padding: '28px 24px', textAlign: 'left' }}>
                <div style={{
                  background: 'rgba(229, 169, 60, 0.06)',
                  border: '1px dashed var(--gold, #e5a93c)',
                  borderRadius: 14,
                  padding: '20px',
                  marginBottom: 24
                }}>
                  <div style={{ fontSize: 11, color: 'var(--muted, #8b8d99)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    MÃ ĐẶT VÉ CINEM
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--gold, #e5a93c)', letterSpacing: '0.05em', margin: '4px 0 12px' }}>
                    {result?.orderCode || booking?.orderCode}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, fontSize: 13, borderTop: '1px dashed rgba(229, 169, 60, 0.2)', paddingTop: 12 }}>
                    <div>
                      <span style={{ color: 'var(--muted, #8b8d99)' }}>Số tiền thanh toán:</span>
                      <div style={{ fontWeight: 800, color: 'var(--gold, #e5a93c)', fontSize: 16 }}>
                        {vnd(result?.amount || booking?.totalAmount)}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--muted, #8b8d99)' }}>Cổng thanh toán:</span>
                      <div style={{ fontWeight: 700, color: 'var(--text, #f0f0f5)' }}>
                        {result?.paymentChannel || 'VNPAY Sandbox'}
                      </div>
                    </div>
                    {result?.transactionId && (
                      <div>
                        <span style={{ color: 'var(--muted, #8b8d99)' }}>Mã giao dịch:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text, #f0f0f5)', fontFamily: 'monospace' }}>
                          {result.transactionId}
                        </div>
                      </div>
                    )}
                    <div>
                      <span style={{ color: 'var(--muted, #8b8d99)' }}>Trạng thái đơn:</span>
                      <div style={{ fontWeight: 800, color: '#10b981' }}>
                        ĐÃ THANH TOÁN (PAID)
                      </div>
                    </div>
                  </div>

                  {booking && (
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed rgba(229, 169, 60, 0.2)', fontSize: 13 }}>
                      <div>Phim: <strong>{booking.movieTitle}</strong></div>
                      <div style={{ marginTop: 2, color: 'var(--muted, #8b8d99)' }}>
                        Phòng: <strong>{booking.roomName}</strong> &bull; Suất: <strong>{(booking.startTime || booking.showtimeStart) ? new Date(booking.startTime || booking.showtimeStart).toLocaleString('vi-VN') : 'Chưa có giờ chiếu'}</strong>
                      </div>
                      {booking.tickets && booking.tickets.length > 0 && (
                        <div style={{ marginTop: 4 }}>
                          Ghế đã chọn: <strong>{booking.tickets.map((t) => t.seatCode).join(', ')}</strong>
                        </div>
                      )}
                      {booking.fnbItems && booking.fnbItems.length > 0 && (
                        <div style={{ marginTop: 4, color: 'var(--gold, #e5a93c)' }}>
                          Bắp nước: {booking.fnbItems.map((i) => `${i.itemName} (×${i.quantity})`).join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Tickets Stubs Recap */}
                {booking?.tickets && booking.tickets.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: 'var(--muted, #8b8d99)', textTransform: 'uppercase' }}>
                      Danh sách vé điện tử ({booking.tickets.length} vé)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {booking.tickets.map((t, idx) => (
                        <div
                          key={t.ticketCode || t.ticketUuid || t.seatCode || idx}
                          style={{
                            background: 'rgba(255,255,255,0.03)',
                            border: '1px solid var(--line, rgba(255,255,255,0.08))',
                            borderRadius: 10,
                            padding: '10px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div>
                            <span style={{ fontWeight: 800, color: 'var(--gold, #e5a93c)', fontSize: 15, marginRight: 8 }}>
                              Ghế {t.seatCode}
                            </span>
                            <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', color: 'var(--muted, #8b8d99)' }}>
                              {t.seatType || 'STANDARD'}
                            </span>
                            <div style={{ fontSize: 12, color: 'var(--muted, #8b8d99)', fontFamily: 'monospace', marginTop: 2 }}>
                              Mã vé: {t.ticketCode}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{vnd(t.unitPrice)}</div>
                            <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>Hợp lệ</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => navigate('/my-tickets')}
                    style={{
                      flex: 1,
                      padding: '12px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'var(--gold, #e5a93c)',
                      color: '#000',
                      fontSize: 14,
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    Xem vé của tôi
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      padding: '12px 18px',
                      borderRadius: 10,
                      border: '1px solid var(--line, rgba(255,255,255,0.2))',
                      background: 'rgba(255,255,255,0.05)',
                      color: 'var(--text, #f0f0f5)',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    In vé
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    style={{
                      padding: '12px 18px',
                      borderRadius: 10,
                      border: '1px solid var(--line, rgba(255,255,255,0.1))',
                      background: 'transparent',
                      color: 'var(--muted, #8b8d99)',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Trang chủ
                  </button>
                </div>
              </div>
            </div>
          )}

          {status === 'unknown' && (
            <div role="status" style={{ padding: '28px 24px', textAlign: 'left' }}>
              <h2>Chưa xác nhận được thanh toán</h2>
              <p>{errorMessage}</p>
              {result?.orderCode && <p>Mã đơn hàng: <strong>{result.orderCode}</strong></p>}
              <Link to="/my-tickets" className="btn btn-gold">Tra cứu trạng thái đơn</Link>
            </div>
          )}

          {/* 3. STATE: FAILED */}
          {status === 'failed' && (
            <div>
              <div style={{
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(185, 28, 28, 0.1) 100%)',
                padding: '32px 24px',
                borderBottom: '1px solid var(--line, rgba(255,255,255,0.08))'
              }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#ef4444',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 32,
                  marginBottom: 16
                }}>
                  ✕
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 6px', color: '#fff' }}>
                  Giao dịch không thành công
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, margin: 0 }}>
                  Thanh toán chưa hoàn tất hoặc khách hàng đã hủy phiên giao dịch.
                </p>
              </div>

              <div style={{ padding: '28px 24px' }}>
                <div style={{
                  padding: '16px',
                  borderRadius: 10,
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#f87171',
                  fontSize: 14,
                  marginBottom: 24,
                  textAlign: 'left',
                  lineHeight: 1.5
                }}>
                  <strong>Lý do:</strong> {errorMessage || 'Giao dịch bị từ chối hoặc hết thời gian thanh toán.'}
                  {result?.orderCode && (
                    <div style={{ marginTop: 8, fontSize: 12, color: 'var(--muted, #8b8d99)' }}>
                      Mã đơn hàng liên quan: <span style={{ fontFamily: 'monospace' }}>{result.orderCode}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    style={{
                      flex: 1,
                      padding: '12px 18px',
                      borderRadius: 10,
                      border: '1px solid var(--line, rgba(255,255,255,0.1))',
                      background: 'rgba(255,255,255,0.05)',
                      color: 'var(--text, #f0f0f5)',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Về trang chủ
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/movies')}
                    style={{
                      flex: 1,
                      padding: '12px 18px',
                      borderRadius: 10,
                      border: 'none',
                      background: 'var(--gold, #e5a93c)',
                      color: '#000',
                      fontSize: 14,
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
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

