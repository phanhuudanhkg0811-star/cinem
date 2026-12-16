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
  Check,
  UtensilsCrossed
} from 'lucide-react'
import { toast } from 'sonner'
import { isCancelled } from '../../utils/fnbHandover'
import '../../styles/ticket-stub.css'

export function FnbReceiptModal({ order, onClose }) {
  const [copied, setCopied] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const receiptRef = useRef(null)

  if (!order) return null
  if (isCancelled(order)) {
    return (
      <div className="ticket-stub-backdrop" onClick={onClose}>
        <div className="lookup-modal-dialog" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="stub-btn-close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
          <p role="status">Đơn bắp nước {order.posReceiptCode} đã hủy.</p>
        </div>
      </div>
    )
  }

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
        style={{ maxWidth: 480 }}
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
            <X size={18} />
          </button>
        </div>

        {/* Printable & Exportable Concession Card */}
        <div ref={receiptRef} className="fnb-receipt-card">
          {/* Header Banner */}
          <div className="fnb-receipt-header">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'rgba(229, 169, 60, 0.15)',
                  border: '1px solid rgba(229, 169, 60, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbbf24'
                }}
              >
                <Popcorn size={20} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <h2
                  style={{
                    margin: 0,
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: '#fbbf24',
                    letterSpacing: '1px',
                    textTransform: 'uppercase'
                  }}
                >
                  Cinem Concession Pass
                </h2>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>
                  Phiếu nhận bắp nước &amp; đồ uống tại quầy
                </p>
              </div>
            </div>
            {/* Notches */}
            <div className="fnb-receipt-notch-left" />
            <div className="fnb-receipt-notch-right" />
          </div>

          <div style={{ padding: '20px' }}>
            {/* Fulfillment Status Pill */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              {isFulfilled ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(34, 197, 94, 0.15)',
                    color: '#4ade80',
                    border: '1px solid rgba(34, 197, 94, 0.4)',
                    padding: '6px 16px',
                    borderRadius: 999,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    letterSpacing: '0.5px'
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>ĐÃ NHẬN MÓN TẠI QUẦY</span>
                </div>
              ) : (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(229, 169, 60, 0.15)',
                    color: '#fbbf24',
                    border: '1px solid rgba(229, 169, 60, 0.4)',
                    padding: '6px 16px',
                    borderRadius: 999,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    letterSpacing: '0.5px'
                  }}
                >
                  <Clock size={15} />
                  <span>CHỜ NHẬN TẠI QUẦY CONCESSION</span>
                </div>
              )}
            </div>

            {/* Receipt Code Box */}
            <div className="concession-code-box">
              <div className="concession-code-title">
                MÃ NHẬN MÓN (RECEIPT CODE)
              </div>
              <div className="concession-code-value">
                <span>{order.posReceiptCode}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 8,
                    color: copied ? '#4ade80' : '#cbd5e1',
                    cursor: 'pointer',
                    padding: '5px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    transition: 'all 0.2s'
                  }}
                  title="Sao chép mã"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            {/* QR Code Container */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
              <div className="concession-qr-wrapper">
                <QRCodeSVG
                  value={order.posReceiptCode}
                  size={144}
                  level="H"
                  includeMargin={false}
                />
              </div>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 8, letterSpacing: '0.5px' }}>
                QUÉT TẠI MÁY ĐỌC QUẦY CONCESSION
              </span>
            </div>

            {/* Customer Details Box */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 16px',
                marginBottom: 16,
                fontSize: '0.84rem'
              }}
            >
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

            {/* Items Summary */}
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  color: '#e2e8f0',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <UtensilsCrossed size={14} style={{ color: '#fbbf24' }} />
                <span>Danh sách phần bắp nước ({items.length})</span>
              </div>
              <div className="concession-items-list" style={{ margin: 0 }}>
                {items.map((it, idx) => (
                  <div key={idx} className="concession-item-row">
                    <div>
                      <span style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.88rem' }}>{it.itemName}</span>
                      <span
                        style={{
                          background: 'rgba(229, 169, 60, 0.15)',
                          color: '#fbbf24',
                          padding: '1px 8px',
                          borderRadius: 999,
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          marginLeft: 8
                        }}
                      >
                        x{it.quantity}
                      </span>
                    </div>
                    <span style={{ fontWeight: 600, color: '#fbbf24', fontSize: '0.88rem' }}>
                      {formatPrice(it.subtotalPrice || it.unitPrice * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Summary */}
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.35)',
                border: '1px solid rgba(229, 169, 60, 0.25)',
                borderRadius: 12,
                padding: '12px 16px',
                marginBottom: 16
              }}
            >
              {order.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#4ade80', marginBottom: 6 }}>
                  <span>Voucher giảm giá:</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#e2e8f0' }}>Tổng thanh toán:</span>
                <span style={{ color: '#fbbf24', fontSize: '1.3rem', fontWeight: 800 }}>{formatPrice(order.totalAmount)}</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textAlign: 'right', marginTop: 4 }}>
                Phương thức: <strong style={{ color: '#94a3b8' }}>{order.paymentMethod || 'MOMO'}</strong>
              </div>
            </div>

            {/* Instruction Guide */}
            <div
              style={{
                background: 'rgba(229, 169, 60, 0.08)',
                border: '1px solid rgba(229, 169, 60, 0.2)',
                borderRadius: 10,
                padding: '10px 14px',
                fontSize: '0.78rem',
                color: '#cbd5e1',
                lineHeight: 1.5,
                display: 'flex',
                gap: 10
              }}
            >
              <AlertCircle size={18} style={{ color: '#fbbf24', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ color: '#fbbf24' }}>Hướng dẫn nhận bắp nước:</strong>
                <p style={{ margin: '3px 0 0', color: '#94a3b8' }}>
                  Quý khách vui lòng đến <strong>Quầy Concession</strong> của rạp, đọc mã <strong>{order.posReceiptCode}</strong> hoặc đưa mã QR cho nhân viên để nhận món nhanh nhất.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Barcode Emblem */}
          <div
            style={{
              background: '#0d111a',
              padding: '12px 20px',
              textAlign: 'center',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              fontSize: '0.75rem',
              color: '#94a3b8'
            }}
          >
            Cinem Luxe Cinema &bull; Hệ Thống Rạp Chiếu Phim Đẳng Cấp
          </div>
        </div>
      </div>
    </div>
  )
}
