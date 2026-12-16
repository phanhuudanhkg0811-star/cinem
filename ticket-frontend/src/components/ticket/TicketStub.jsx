import { useCallback, useState, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import {
  Download,
  Image as ImageIcon,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Popcorn,
  Film,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import { useQuery } from '../../hooks/useQuery'
import { displayableTickets, isDisplayableTicket, paymentLabel } from '../../utils/ticketPresentation'
import { ticketService } from '../../services/ticketService'
import '../../styles/ticket-stub.css'

export function TicketStub({ order, initialTicketUuid = null, isGuest = false, onClose }) {
  const ticketsList = displayableTickets(order)
  const [selectedCode, setSelectedCode] = useState(null)
  const activeTicket = ticketsList.find((ticket) => ticket.ticketCode === selectedCode)
    ?? ticketsList.find((ticket) => ticket.ticketUuid === initialTicketUuid)
    ?? ticketsList[0]

  return (
    <div className="ticket-modal-overlay" onClick={onClose}>
      <div className="ticket-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="ticket-modal-header">
          <div className="ticket-modal-title">
            <Film style={{ color: 'var(--gold, #e5a93c)' }} size={22} />
            <span>Cuống vé điện tử (E-Ticket)</span>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {/* Seat tabs if multiple tickets in order */}
        {ticketsList.length > 1 && (
          <div className="stub-ticket-selector">
            {ticketsList.map((t, idx) => (
              <button
                key={t.ticketUuid || idx}
                type="button"
                className={`stub-seat-tab ${activeTicket === t ? 'active' : ''}`}
                onClick={() => setSelectedCode(t.ticketCode)}
              >
                Ghế {t.seatCode} ({t.seatType || 'STANDARD'})
              </button>
            ))}
          </div>
        )}

        {activeTicket ? (
          <TicketContent key={activeTicket.ticketCode} order={order} ticket={activeTicket} isGuest={isGuest} />
        ) : (
          <p role="status" className="ticket-modal-title">
            {paymentLabel(order?.status)}{order?.status === 'PAID' && ' · Chưa có vé điện tử khả dụng'}
          </p>
        )}
      </div>
    </div>
  )
}

function TicketContent({ order, ticket, isGuest }) {
  const [isExporting, setIsExporting] = useState(false)
  const stubRef = useRef(null)
  // Guest lookups already include the ticket status; the rich detail endpoint is for members.
  const fetchDetail = useCallback(() => ticketService.getTicketDetail(ticket.ticketUuid), [ticket.ticketUuid])
  const { data: detail } = useQuery(fetchDetail, { enabled: !isGuest && Boolean(ticket.ticketUuid) })
  const ticketDetail = detail?.ticketUuid === ticket.ticketUuid ? detail : null
  const activeTicket = ticketDetail ?? ticket
  if (!isDisplayableTicket(activeTicket)) {
    return <p role="status" className="ticket-modal-title">Vé điện tử không còn khả dụng</p>
  }

  const movie = ticketDetail?.movie || order?.movie || {
    title: order?.movieTitle,
    posterUrl: order?.moviePoster
  }
  const showtime = ticketDetail?.showtime || order?.showtime || {
    roomName: order?.roomName,
    roomType: order?.roomType,
    startTime: order?.startTime
  }

  // Helper capturing canvas with font-ready guarantee & Canvas fillText baseline interceptor
  const captureTicketCanvas = async (element) => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }

    // Intercept native Canvas fillText to eliminate html2canvas's hardcoded +2px baseline bug
    const originalFillText = CanvasRenderingContext2D.prototype.fillText
    const BASELINE_COMPENSATION_PX = 3 // Offsets html2canvas font metrics baseline drop

    try {
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
        const adjustedY = y - BASELINE_COMPENSATION_PX
        if (maxWidth !== undefined) {
          return originalFillText.call(this, text, x, adjustedY, maxWidth)
        }
        return originalFillText.call(this, text, x, adjustedY)
      }

      return await html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#14161d',
        logging: false,
        onclone: (clonedDoc) => {
          const el = clonedDoc.querySelector('.cinema-ticket-stub')
          if (el) {
            el.style.boxShadow = 'none'
            el.style.transform = 'none'
          }
        }
      })
    } finally {
      // Restore standard canvas fillText immediately
      CanvasRenderingContext2D.prototype.fillText = originalFillText
    }
  }

  const handleDownloadImage = async () => {
    if (!stubRef.current) return
    setIsExporting(true)
    try {
      const element = stubRef.current
      const canvas = await captureTicketCanvas(element)
      const link = document.createElement('a')
      const code = activeTicket?.ticketCode || 'cinem-ticket'
      link.download = `Cinem-Ticket-${code}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success('Đã tải hình ảnh cuống vé thành công!')
    } catch (err) {
      console.error('Failed to export image:', err)
      toast.error('Không thể tạo ảnh vé. Vui lòng thử lại.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!stubRef.current) return
    setIsExporting(true)
    try {
      const element = stubRef.current
      const canvas = await captureTicketCanvas(element)

      const imgData = canvas.toDataURL('image/png')

      // Convert CSS px to mm (1 px ≈ 0.264583 mm at 96 DPI)
      // Generates exact 1:1 page dimensions for the ticket card with ZERO borders
      const pdfW = element.offsetWidth * 0.264583
      const pdfH = element.offsetHeight * 0.264583

      const pdf = new jsPDF({
        orientation: pdfW > pdfH ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [pdfW, pdfH]
      })

      pdf.addImage(imgData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST')

      const code = activeTicket?.ticketCode || 'cinem-ticket'
      pdf.save(`Cinem-Ticket-${code}.pdf`)
      toast.success('Đã tải cuống vé PDF thành công!')
    } catch (err) {
      console.error('Failed to export PDF:', err)
      toast.error('Không thể xuất file PDF. Vui lòng thử lại.')
    } finally {
      setIsExporting(false)
    }
  }

  const handlePrint = () => {
    window.focus()
    window.print()
  }

  const formatShowDate = (iso) => {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return d.toLocaleDateString('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    } catch {
      return iso
    }
  }

  const formatShowTime = (iso) => {
    if (!iso) return ''
    try {
      const d = new Date(iso)
      return d.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })
    } catch {
      return iso
    }
  }

  const isCheckedIn = activeTicket.status === 'CHECKED_IN' || ticket.status === 'CHECKED_IN'
  const ageRating = movie.ageRating || 'P'

  return (
    <>
      {/* Main Printable Ticket Stub */}
      <div className="cinema-ticket-stub" ref={stubRef}>
        {/* Main Body */}
        <div className="ticket-main">
          <div className="ticket-top-banner">
            <div className="ticket-cinema-brand">
              <span style={{ fontSize: '1.25rem' }}>★</span>
              CINEM LUXE
            </div>
            <div className="ticket-top-meta">
              <span className="ticket-code-pill">
                {activeTicket.ticketCode}
              </span>
              {isCheckedIn ? (
                <span className="status-badge paid" style={{ fontSize: '0.7rem' }}>
                  <CheckCircle2 size={12} style={{ display: 'inline', marginRight: 4 }} />
                  ĐÃ SOÁT VÉ
                </span>
              ) : (
                <span className="status-badge upcoming" style={{ fontSize: '0.7rem' }}>
                  <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                  HỢP LỆ
                </span>
              )}
            </div>
          </div>

          <div className="ticket-movie-header">
            <h2 className="ticket-movie-title">{movie.title || 'Tên phim chiếu rạp'}</h2>
            <div className="ticket-badges-row">
              <span className="ticket-tag format">{movie.format || '2D'}</span>
              {/* Specific ticket-tag-age class prevents collision with global index.css .age */}
              <span className={`ticket-tag-age age-${ageRating}`}>
                {ageRating}
              </span>
              {movie.durationMinutes > 0 && (
                <span className="ticket-tag lang">{movie.durationMinutes} phút</span>
              )}
              {movie.language && (
                <span className="ticket-tag lang">{movie.language}</span>
              )}
            </div>
          </div>

          <div className="ticket-details-grid">
            <div className="ticket-detail-item">
              <span className="ticket-detail-label">Phòng chiếu</span>
              <span className="ticket-detail-val">{showtime.roomName || 'Cinema Hall'}</span>
            </div>
            <div className="ticket-detail-item">
              <span className="ticket-detail-label">Số ghế</span>
              <span className="ticket-detail-val seat-highlight">
                {activeTicket.seatCode || '—'}
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginLeft: 6 }}>
                  ({activeTicket?.seatType || 'STANDARD'})
                </span>
              </span>
            </div>
            <div className="ticket-detail-item">
              <span className="ticket-detail-label">Ngày chiếu</span>
              <span className="ticket-detail-val">{formatShowDate(showtime.startTime)}</span>
            </div>
            <div className="ticket-detail-item">
              <span className="ticket-detail-label">Suất chiếu</span>
              <span className="ticket-detail-val">
                {formatShowTime(showtime.startTime)} - {formatShowTime(showtime.endTime)}
              </span>
            </div>
          </div>

          {/* F&B line summary if present */}
          {(order?.fnbSummary || (ticketDetail?.fnbLines && ticketDetail.fnbLines.length > 0)) && (
            <div className="ticket-fnb-block">
              <div className="ticket-fnb-title">
                <Popcorn size={14} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
                Bắp nước đi kèm:
              </div>
              <div>
                {ticketDetail?.fnbLines
                  ? ticketDetail.fnbLines.map((l) => `${l.itemName} x${l.quantity}`).join(', ')
                  : order?.fnbSummary}
              </div>
            </div>
          )}
        </div>

        {/* Perforated Divider */}
        <div className="ticket-perforation">
          <div className="notch-top" />
          <div className="perforation-line" />
          <div className="notch-bottom" />
        </div>

        {/* Right/Stub QR Code Section */}
        <div className="ticket-stub-side">
          {isCheckedIn ? (
            <div className="ticket-scan-hint">Vé này đã được sử dụng.</div>
          ) : (
            <>
              <div className="qr-code-wrapper">
                <QRCodeSVG value={activeTicket.qrPayload} size={120} level="M" includeMargin={false} />
              </div>
              <div className="ticket-scan-hint">Quét mã QR tại cổng soát vé vào rạp</div>
              <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', color: 'var(--gold, #e5a93c)' }}>
                {activeTicket.seatCode} • {activeTicket.ticketCode.split('-').at(-1)}
              </div>
              <div className="ticket-security-pill">
                <ShieldCheck size={13} />
                <span>Chữ ký số HMAC-SHA256</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Action Toolbar */}
      {!isCheckedIn && (
        <div className="ticket-toolbar">
          <button
            type="button"
            className="ticket-tool-btn primary"
            onClick={handleDownloadPdf}
            disabled={isExporting}
          >
            <Download size={18} />
            <span>{isExporting ? 'Đang tạo file...' : 'Tải vé PDF'}</span>
          </button>
          <button
            type="button"
            className="ticket-tool-btn"
            onClick={handleDownloadImage}
            disabled={isExporting}
          >
            <ImageIcon size={18} />
            <span>Lưu ảnh PNG</span>
          </button>
          <button
            type="button"
            className="ticket-tool-btn"
            onClick={handlePrint}
            title="Mở hộp thoại In / Lưu thành file PDF chuẩn vector không vỡ hạt"
          >
            <Printer size={18} />
            <span>In vé / Lưu PDF (Vector)</span>
          </button>
        </div>
      )}
    </>
  )
}
