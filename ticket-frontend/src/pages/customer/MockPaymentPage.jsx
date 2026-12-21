import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { paymentService } from '../../services/paymentService'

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
    <div style={{ minHeight: '100vh', background: 'var(--bg, #0f1015)', color: 'var(--text, #f0f0f5)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '0.1em', color: 'var(--gold, #e5a93c)' }}>
            CINEM
          </span>
          <span style={{
            fontSize: 11,
            fontWeight: 800,
            textTransform: 'uppercase',
            padding: '2px 8px',
            borderRadius: 4,
            background: 'rgba(229, 169, 60, 0.15)',
            color: 'var(--gold, #e5a93c)',
            border: '1px solid rgba(229, 169, 60, 0.3)'
          }}>
            Payment Gateway Sandbox
          </span>
        </div>

        <div style={{ fontSize: 13, color: 'var(--muted, #8b8d99)' }}>
          Môi trường mô phỏng thanh toán đồ án
        </div>
      </header>

      {/* Main Sandbox Checkout Area */}
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
        <div style={{
          width: '100%',
          maxWidth: 520,
          background: 'var(--card-bg, #181920)',
          border: '1px solid var(--line, rgba(255,255,255,0.1))',
          borderRadius: 16,
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          overflow: 'hidden'
        }}>
          {/* Card Top Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(229, 169, 60, 0.2) 0%, rgba(229, 90, 60, 0.1) 100%)',
            padding: '24px 28px',
            borderBottom: '1px solid var(--line, rgba(255,255,255,0.08))'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold, #e5a93c)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {channelTitle}
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: '4px 0 0', color: '#fff' }}>
                  Xác nhận giao dịch thử nghiệm
                </h2>
              </div>
              <div style={{
                textAlign: 'right',
                background: 'rgba(0,0,0,0.3)',
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.06)'
              }}>
                <div style={{ fontSize: 10, color: 'var(--muted, #8b8d99)', textTransform: 'uppercase' }}>Hết hạn sau</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: countdown < 120 ? '#ef4444' : 'var(--gold, #e5a93c)' }}>
                  {formatCountdown(countdown)}
                </div>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div style={{ padding: '28px' }}>
            {errorMsg && (
              <div style={{
                padding: '12px 16px',
                borderRadius: 8,
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
                fontSize: 13,
                marginBottom: 20
              }}>
                <div role="alert">{errorMsg}</div>
                {needsStatusCheck && (
                  <Link to="/my-tickets" className="btn btn-ghost" style={{ display: 'inline-flex', marginTop: 10 }}>
                    Tra cứu trạng thái đơn
                  </Link>
                )}
              </div>
            )}

            <div style={{
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--line, rgba(255,255,255,0.06))',
              borderRadius: 12,
              padding: '16px 20px',
              marginBottom: 24
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13 }}>
                <span style={{ color: 'var(--muted, #8b8d99)' }}>Mã đơn hàng:</span>
                <span style={{ fontWeight: 700, color: 'var(--text, #f0f0f5)', fontFamily: 'monospace', fontSize: 14 }}>
                  {orderCode || 'N/A'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13 }}>
                <span style={{ color: 'var(--muted, #8b8d99)' }}>Cổng thanh toán:</span>
                <span style={{ fontWeight: 700, color: 'var(--gold, #e5a93c)' }}>
                  {channelTitle}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13 }}>
                <span style={{ color: 'var(--muted, #8b8d99)' }}>Trạng thái:</span>
                <span style={{ fontWeight: 700, color: '#38bdf8' }}>
                  Đang chờ khách thanh toán
                </span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: 12,
                borderTop: '1px dashed var(--line, rgba(255,255,255,0.1))',
                fontSize: 15
              }}>
                <span style={{ fontWeight: 700, color: 'var(--text, #f0f0f5)' }}>Số tiền cần thanh toán:</span>
                <span style={{ fontWeight: 900, color: 'var(--gold, #e5a93c)', fontSize: 18 }}>
                  {formatPrice(amount)}
                </span>
              </div>
            </div>

            <div style={{
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: 8,
              padding: '12px 16px',
              fontSize: 12,
              color: '#93c5fd',
              lineHeight: 1.5,
              marginBottom: 28
            }}>
              💡 <strong>Lưu ý kiểm thử (UCS 4.2.2.3):</strong> Trang này mô phỏng giao thức thanh toán tức thời không phụ thuộc kết nối internet đến cổng ngoài, đảm bảo buổi thuyết trình / demo không bị gián đoạn.
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button
                type="button"
                disabled={isLoading || needsStatusCheck || countdown === 0}
                onClick={() => handleSimulatePayment(true)}
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: 800,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 15px rgba(16, 185, 129, 0.35)',
                  transition: 'all 0.2s ease',
                  opacity: isLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8
                }}
              >
                <span>✓</span>
                <span>{isLoading ? 'Đang xử lý...' : 'Xác nhận thanh toán thành công (Simulate 00)'}</span>
              </button>

              <button
                type="button"
                disabled={isLoading || needsStatusCheck || countdown === 0}
                onClick={() => handleSimulatePayment(false)}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: 10,
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  background: 'rgba(239, 68, 68, 0.08)',
                  color: '#ef4444',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  opacity: isLoading ? 0.7 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8
                }}
              >
                <span>✕</span>
                <span>Hủy giao dịch (Simulate 24)</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

