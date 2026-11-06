import { useState } from 'react'
import { Search, X, AlertCircle, Popcorn, Ticket } from 'lucide-react'
import { toast } from 'sonner'
import { fnbService } from '../../services/fnbService'
import { ticketService } from '../../services/ticketService'

export function GuestOrderLookupModal({ onClose, onFoundFnbOrder, onFoundBookingOrder }) {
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
      setError('Vui lòng nhập mã đơn hàng (FNB-... hoặc CNM-...)')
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
        if (bookingOrder.customerEmail && bookingOrder.customerEmail.toLowerCase() !== mail.toLowerCase()) {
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

  return (
    <div className="ticket-stub-backdrop" onClick={onClose}>
      <div
        className="ticket-stub-modal-content"
        style={{ maxWidth: 460 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={22} style={{ color: 'var(--gold, #e5a93c)' }} />
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#f8fafc' }}>
              Tra Cứu Đơn Hàng &amp; Vé
            </h3>
          </div>
          <button
            type="button"
            className="stub-btn-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.875rem', color: '#94a3b8', marginTop: 0, marginBottom: 20, lineHeight: 1.5 }}>
          Dành cho khách vãng lai (không có tài khoản) hoặc muốn tra cứu nhanh biên nhận bắp nước hay vé xem phim điện tử.
        </p>

        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 16,
              fontSize: '0.85rem',
              color: '#f87171',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLookup}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: 6 }}>
              Mã đơn hàng / Biên nhận <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              placeholder="VD: FNB-A1B2C3D4 hoặc CNM-20261106-..."
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: 8,
                color: '#f8fafc',
                fontSize: '0.95rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
            <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: '0.75rem', color: '#64748b' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Popcorn size={12} /> Bắp nước: bắt đầu bằng <code>FNB-</code>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Ticket size={12} /> Vé phim: bắt đầu bằng <code>CNM-</code>
              </span>
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: 6 }}>
              Địa chỉ Email đặt hàng <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="email"
              placeholder="VD: guest@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: 8,
                color: '#f8fafc',
                fontSize: '0.95rem',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={loading}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-gold"
              disabled={loading}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Search size={16} />
              <span>{loading ? 'Đang tra cứu...' : 'Tra cứu đơn'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
