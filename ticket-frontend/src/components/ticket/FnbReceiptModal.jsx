import { useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import html2canvas from 'html2canvas'
import {
  X,
  Printer,
  Download,
  Popcorn,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check
} from 'lucide-react'
import { toast } from 'sonner'
import '../../styles/ticket-stub.css'

export function FnbReceiptModal({ order, onClose }) {
  const [copied, setCopied] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const receiptRef = useRef(null)

  if (!order) return null

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount || 0)
  }

  const formatDateTime = (iso) => {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return d.toLocaleDateString('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return iso
    }
  }

  const handleCopyCode = () => {
    if (!order?.posReceiptCode) return
    navigator.clipboard.writeText(order.posReceiptCode)
    setCopied(true)
    toast.success('Đã sao chép mã đơn bắp nước!')
    setTimeout(() => setCopied(false), 2000)
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadImage = async () => {
    if (!receiptRef.current) return
    setIsExporting(true)
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready
      }
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0f172a',
        logging: false
      })
      const link = document.createElement('a')
      link.download = `Cinem-FnbReceipt-${order.posReceiptCode}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success('Đã tải hình ảnh phiếu nhận món!')
    } catch (err) {
      console.error('Lỗi xuất hình ảnh phiếu bắp nước:', err)
      toast.error('Không thể tải ảnh phiếu nhận món. Vui lòng thử lại!')
    } finally {
      setIsExporting(false)
    }
  }

  const isFulfilled = order.fulfillmentStatus === 'FULFILLED'
  const items = order.items || []

  return (
    <div className="ticket-stub-backdrop" onClick={onClose}>
      <div
        className="ticket-stub-modal-content"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="ticket-stub-topbar">
          <div className="stub-actions-left">
            <button
              type="button"
              className="stub-btn-action"
              onClick={handlePrint}
              title="In phiếu nhận món"
            >
              <Printer size={16} />
              <span>In phiếu</span>
            </button>
            <button
              type="button"
              className="stub-btn-action"
              onClick={handleDownloadImage}
              disabled={isExporting}
              title="Tải ảnh PNG"
            >
              <Download size={16} />
              <span>{isExporting ? 'Đang xuất...' : 'Tải ảnh PNG'}</span>
            </button>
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

        {/* Printable & Exportable Card */}
        <div
          ref={receiptRef}
          style={{
            background: 'linear-gradient(180deg, #161e2e 0%, #0f172a 100%)',
            border: '1px solid rgba(229, 169, 60, 0.3)',
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            color: '#f8fafc'
          }}
        >
          {/* Header Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #1e293b, #0f172a)',
              padding: '24px 20px',
              textAlign: 'center',
              borderBottom: '2px solid #e5a93c',
              position: 'relative'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 4 }}>
              <Popcorn size={24} style={{ color: '#e5a93c' }} />
              <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#e5a93c', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Cinem Luxe Concession
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>
              Phiếu nhận bắp nước &amp; đồ uống tại quầy
            </p>
          </div>

          <div style={{ padding: '24px 20px' }}>
            {/* Status Banner */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              {isFulfilled ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80', border: '1px solid rgba(34, 197, 94, 0.4)', padding: '6px 14px', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 }}>
                  <CheckCircle2 size={16} />
                  <span>ĐÃ NHẬN MÓN TẠI QUẦY</span>
                </div>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(229, 169, 60, 0.15)', color: '#fbbf24', border: '1px solid rgba(229, 169, 60, 0.4)', padding: '6px 14px', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 }}>
                  <Clock size={16} />
                  <span>CHỜ NHẬN TẠI QUẦY CONCESSION</span>
                </div>
              )}
            </div>

            {/* Receipt Code Box */}
            <div
              style={{
                background: '#1e293b',
                border: '1px dashed #e5a93c',
                borderRadius: 12,
                padding: '16px',
                textAlign: 'center',
                marginBottom: 20
              }}
            >
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>
                Mã Nhận Món (Receipt Code)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fbbf24', letterSpacing: '2px', fontFamily: 'monospace' }}>
                  {order.posReceiptCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title="Sao chép mã"
                >
                  {copied ? <Check size={18} style={{ color: '#4ade80' }} /> : <Copy size={18} />}
                </button>
              </div>
            </div>

            {/* QR Code */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
              <div style={{ background: '#ffffff', padding: 12, borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}>
                <QRCodeSVG
                  value={order.posReceiptCode}
                  size={140}
                  level="H"
                  includeMargin={false}
                />
              </div>
            </div>

            {/* Customer Info */}
            <div style={{ background: '#131b2e', borderRadius: 8, padding: '12px 16px', marginBottom: 20, fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#94a3b8' }}>Khách hàng:</span>
                <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{order.customerName || 'Khách vãng lai'}</span>
              </div>
              {order.customerPhone && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#94a3b8' }}>Số điện thoại:</span>
                  <span style={{ color: '#f1f5f9' }}>{order.customerPhone}</span>
                </div>
              )}
              {order.customerEmail && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#94a3b8' }}>Email:</span>
                  <span style={{ color: '#f1f5f9' }}>{order.customerEmail}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Thời gian đặt:</span>
                <span style={{ color: '#f1f5f9' }}>{formatDateTime(order.createdAt)}</span>
              </div>
            </div>

            {/* Items Summary Table */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 8, borderBottom: '1px solid #1e293b', paddingBottom: 6 }}>
                Danh sách phần bắp nước
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.875rem',
                      padding: '4px 0'
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 600, color: '#f8fafc' }}>{it.itemName}</span>
                      <span style={{ color: '#94a3b8', marginLeft: 8 }}>x{it.quantity}</span>
                    </div>
                    <span style={{ fontWeight: 600, color: '#fbbf24' }}>
                      {formatPrice(it.subtotalPrice || it.unitPrice * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Breakdown */}
            <div style={{ borderTop: '1px solid #1e293b', paddingTop: 12, marginBottom: 20 }}>
              {order.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: '#4ade80', marginBottom: 6 }}>
                  <span>Voucher giảm giá ({order.couponCode || 'Ưu đãi'}):</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.05rem', fontWeight: 700 }}>
                <span>Tổng thanh toán:</span>
                <span style={{ color: '#fbbf24', fontSize: '1.25rem' }}>{formatPrice(order.totalAmount)}</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'right', marginTop: 2 }}>
                Phương thức: {order.paymentMethod || 'MOMO'}
              </div>
            </div>

            {/* Notice Guide */}
            <div
              style={{
                background: 'rgba(229, 169, 60, 0.08)',
                border: '1px solid rgba(229, 169, 60, 0.2)',
                borderRadius: 8,
                padding: '12px 14px',
                fontSize: '0.8rem',
                color: '#cbd5e1',
                lineHeight: 1.5,
                display: 'flex',
                gap: 10
              }}
            >
              <AlertCircle size={20} style={{ color: '#fbbf24', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Hướng dẫn nhận món tại rạp:</strong>
                <p style={{ margin: '4px 0 0', color: '#94a3b8' }}>
                  Quý khách vui lòng đến trực tiếp <strong>Quầy Bắp Nước (Concession Bar)</strong> của cụm rạp Cinem, xuất trình mã QR hoặc đọc mã <strong>{order.posReceiptCode}</strong> để nhận phần bắp nước nhanh chóng nhất.
                </p>
              </div>
            </div>
          </div>

          {/* Card Footer */}
          <div
            style={{
              background: '#0a0f1d',
              padding: '12px 20px',
              textAlign: 'center',
              borderTop: '1px solid #1e293b',
              fontSize: '0.75rem',
              color: '#64748b'
            }}
          >
            Cinem Luxe Cinema &bull; www.cinem.vn
          </div>
        </div>
      </div>
    </div>
  )
}
