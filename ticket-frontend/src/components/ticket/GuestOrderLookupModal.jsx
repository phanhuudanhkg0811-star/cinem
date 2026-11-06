import { useState } from 'react'
import { Search, X, AlertCircle, Popcorn, Ticket, Mail, Hash, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { fnbService } from '../../services/fnbService'
import { ticketService } from '../../services/ticketService'
import '../../styles/ticket-stub.css'

export function GuestOrderLookupModal({ onClose, onFoundFnbOrder, onFoundBookingOrder }) {
  const [orderType, setOrderType] = useState('ticket') // 'ticket' | 'fnb'
  const [orderCode, setOrderCode] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLookup = async (e) => {
    e.preventDefault()
    setError('')

    const code = orderCode.trim()
    const mail = email.trim()

    if (!code) {
      setError('Vui lòng nhập mã đơn hàng (VD: CNM-... hoặc FNB-...)')
      return
    }
    if (!mail) {
      setError('Vui lòng nhập địa chỉ email đã dùng khi đặt hàng')
      return
    }

    setLoading(true)
    try {
      if (code.toUpperCase().startsWith('FNB-')) {
        // F&B order lookup
        const fnbOrder = await fnbService.lookupGuestOrder(code, mail)
        toast.success('Đã tìm thấy đơn bắp nước!')
        onClose()
        onFoundFnbOrder(fnbOrder)
      } else {
        // Booking ticket order lookup
        const bookingOrder = await ticketService.getOrderByCode(code)
        const expectedEmail = (bookingOrder.customerEmail || bookingOrder.guestEmail || '').toLowerCase()
        if (expectedEmail && expectedEmail !== mail.toLowerCase()) {
          throw new Error('Địa chỉ email không khớp với đơn đặt vé này.')
        }
        toast.success('Đã tìm thấy đơn đặt vé!')
        onClose()
        onFoundBookingOrder(bookingOrder)
      }
    } catch (err) {
      console.error('Lỗi tra cứu đơn hàng:', err)
      const msg = err.response?.data?.message || err.message || 'Không tìm thấy đơn hàng phù hợp với thông tin đã nhập.'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleTypeSwitch = (type) => {
    setOrderType(type)
    setError('')
    if (type === 'fnb' && (!orderCode || orderCode.startsWith('CNM-'))) {
      setOrderCode('FNB-')
    } else if (type === 'ticket' && (!orderCode || orderCode.startsWith('FNB-'))) {
      setOrderCode('CNM-')
    }
  }

  return (
    <div className="ticket-stub-backdrop" onClick={onClose}>
      <div className="lookup-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: 'rgba(229, 169, 60, 0.15)',
                border: '1px solid rgba(229, 169, 60, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbbf24'
              }}
            >
              <Search size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
                Tra Cứu Đơn Hàng &amp; Vé
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                Tra cứu nhanh vé xem phim hoặc đơn bắp nước
              </p>
            </div>
          </div>
          <button
            type="button"
            className="stub-btn-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Type Toggle Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            padding: 4,
            background: 'rgba(0, 0, 0, 0.4)',
            borderRadius: 12,
            marginBottom: 20,
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <button
            type="button"
            onClick={() => handleTypeSwitch('ticket')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: orderType === 'ticket' ? 'rgba(229, 169, 60, 0.2)' : 'transparent',
              color: orderType === 'ticket' ? '#fbbf24' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: orderType === 'ticket' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none'
            }}
          >
            <Ticket size={16} />
            <span>Vé Xem Phim</span>
          </button>

          <button
            type="button"
            onClick={() => handleTypeSwitch('fnb')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: orderType === 'fnb' ? 'rgba(229, 169, 60, 0.2)' : 'transparent',
              color: orderType === 'fnb' ? '#fbbf24' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: orderType === 'fnb' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none'
            }}
          >
            <Popcorn size={16} />
            <span>Đơn Bắp Nước</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              borderRadius: 10,
              padding: '10px 14px',
              marginBottom: 16,
              fontSize: '0.84rem',
              color: '#fca5a5',
              display: 'flex',
              alignItems: 'center',
              gap: 10
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, color: '#ef4444' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLookup}>
          {/* Order Code Field */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#e2e8f0',
                marginBottom: 6
              }}
            >
              Mã đơn hàng / Biên nhận <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                  pointerEvents: 'none'
                }}
              >
                <Hash size={16} />
              </div>
              <input
                type="text"
                placeholder={orderType === 'fnb' ? 'VD: FNB-A1B2C3D4' : 'VD: CNM-20261106-...'}
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 38px',
                  background: 'rgba(0, 0, 0, 0.35)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 10,
                  color: '#fbbf24',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  letterSpacing: '0.5px',
                  fontFamily: 'monospace',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#e5a93c')}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(255, 255, 255, 0.15)')}
              />
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 5 }}>
              {orderType === 'fnb'
                ? 'Mã biên nhận bắp nước 8 ký tự, bắt đầu bằng FNB-'
                : 'Mã đơn đặt vé xem phim điện tử, bắt đầu bằng CNM-'}
            </div>
          </div>

          {/* Email Field */}
          <div style={{ marginBottom: 22 }}>
            <label
              style={{
                display: 'block',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#e2e8f0',
                marginBottom: 6
              }}
            >
              Địa chỉ Email đã dùng khi đặt hàng <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                  pointerEvents: 'none'
                }}
              >
                <Mail size={16} />
              </div>
              <input
                type="email"
                placeholder="VD: guest@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px 11px 38px',
                  background: 'rgba(0, 0, 0, 0.35)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 10,
                  color: '#f8fafc',
                  fontSize: '0.95rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#e5a93c')}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(255, 255, 255, 0.15)')}
              />
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 5 }}>
              Email dùng để xác thực quyền xem thông tin vé/đơn hàng
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="stub-btn-action"
              onClick={onClose}
              disabled={loading}
              style={{ padding: '10px 20px', borderRadius: 10 }}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-gold"
              disabled={loading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 22px',
                borderRadius: 10,
                fontWeight: 700
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Đang tra cứu...</span>
                </>
              ) : (
                <>
                  <Search size={16} />
                  <span>Tra cứu ngay</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
