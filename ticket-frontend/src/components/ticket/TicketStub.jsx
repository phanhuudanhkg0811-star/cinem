import { useState, useRef, useEffect } from 'react'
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
import { ticketService } from '../../services/ticketService'
import '../../styles/ticket-stub.css'

export function TicketStub({ order, initialTicketUuid = null, onClose }) {
  const ticketsList = order?.tickets || []
  const [activeTicketIndex, setActiveTicketIndex] = useState(0)
  const [ticketDetail, setTicketDetail] = useState(null)
  const [isExporting, setIsExporting] = useState(false)
  const stubRef = useRef(null)

  // Initialize or fetch details
  useEffect(() => {
    let isMounted = true

    async function loadDetail() {
      const currentUuid = initialTicketUuid || (order?.tickets && order.tickets[activeTicketIndex]?.ticketUuid)
      if (!currentUuid) return

      try {
        const detail = await ticketService.getTicketDetail(currentUuid)
        if (isMounted) {
          setTicketDetail(detail)
        }
      } catch (err) {
        console.warn('Could not fetch rich ticket detail, fallback to order summary:', err)
      }
    }

    loadDetail()
    return () => {
      isMounted = false
    }
  }, [initialTicketUuid, order, activeTicketIndex])

  // Select active ticket
  const activeTicket = ticketsList[activeTicketIndex] || order?.tickets?.[0] || null

  const movie = ticketDetail?.movie || order?.movie || {}
  const showtime = ticketDetail?.showtime || order?.showtime || {}

  const handleDownloadImage = async () => {
    if (!stubRef.current) return
    setIsExporting(true)
    try {
      const element = stubRef.current
      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#14161d',
        logging: false
      })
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
      const canvas = await html2canvas(element, {
        scale: 3, // High resolution for vector-like clarity
        useCORS: true,
        backgroundColor: '#14161d',
        logging: false
      })

      const imgData = canvas.toDataURL('image/png')

      // Use standard A5 landscape (210mm x 148mm)
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a5'
      })

      const pageWidth = pdf.internal.pageSize.getWidth() // ~210 mm
      const pageHeight = pdf.internal.pageSize.getHeight() // ~148 mm

      // 1. Fill luxury cinema background
      pdf.setFillColor(18, 20, 26) // #12141a
      pdf.rect(0, 0, pageWidth, pageHeight, 'F')

      // 2. Add top branding
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(9)
      pdf.setTextColor(229, 169, 60) // Gold
      pdf.text('★  C I N E M   L U X E  •  V É   Đ I Ệ N   T Ử   C H Í N H   T H Ứ C', pageWidth / 2, 14, { align: 'center' })

      // 3. Proportional ticket stub sizing & placement
      const marginX = 14
      const maxW = pageWidth - marginX * 2 // 182 mm
      const maxH = pageHeight - 34 // 114 mm
      const imgAspect = canvas.width / canvas.height

      let ticketW = maxW
      let ticketH = ticketW / imgAspect
      if (ticketH > maxH) {
        ticketH = maxH
        ticketW = ticketH * imgAspect
      }

      const posX = (pageWidth - ticketW) / 2
      const posY = 19 + (maxH - ticketH) / 2

      pdf.addImage(imgData, 'PNG', posX, posY, ticketW, ticketH, undefined, 'FAST')

      // 4. Add bottom verification notice
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7.5)
      pdf.setTextColor(148, 163, 184) // Muted slate
      pdf.text(
        'Vui lòng xuất trình mã QR tại cổng kiểm soát vé vào rạp  •  Hotline hỗ trợ: 1900-CINEM  •  www.cinem.vn',
        pageWidth / 2,
        pageHeight - 6,
        { align: 'center' }
      )

      const code = activeTicket?.ticketCode || 'cinem-ticket'
      pdf.save(`Cinem-Ticket-${code}.pdf`)
      toast.success('Đã xuất vé PDF chuẩn A5 thành công!')
    } catch (err) {
      console.error('Failed to export PDF:', err)
      toast.error('Không thể xuất file PDF. Vui lòng thử lại.')
    } finally {
      setIsExporting(false)
    }
  }

  const handlePrint = () => {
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

  const qrData = activeTicket?.qrPayload || ticketDetail?.qrPayload || 'CINEM-OFFLINE-TICKET'
  const isCheckedIn = activeTicket?.status === 'CHECKED_IN' || ticketDetail?.status === 'CHECKED_IN'
  const ageRating = movie.ageRating || 'P'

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
        {ticketsList && ticketsList.length > 1 && (
          <div className="stub-ticket-selector">
            {ticketsList.map((t, idx) => (
              <button
                key={t.ticketUuid || idx}
                type="button"
                className={`stub-seat-tab ${activeTicketIndex === idx ? 'active' : ''}`}
                onClick={() => setActiveTicketIndex(idx)}
              >
                Ghế {t.seatCode} ({t.seatType || 'STANDARD'})
              </button>
            ))}
          </div>
        )}

        {/* Main Printable Ticket Stub */}
        <div className="cinema-ticket-stub" ref={stubRef}>
          {/* Main Body */}
          <div className="ticket-main">
            <div className="ticket-top-banner">
              <div className="ticket-cinema-brand">
                <span style={{ fontSize: '1.3rem' }}>★</span>
                CINEM LUXE
              </div>
              <div className="ticket-top-meta">
                <span className="ticket-code-pill">
                  {activeTicket?.ticketCode || ticketDetail?.ticketCode || 'TCK-CINEM'}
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
                  {activeTicket?.seatCode || 'A01'}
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
            <div className="qr-code-wrapper">
              <QRCodeSVG
                value={qrData}
                size={120}
                level="M"
                includeMargin={false}
              />
            </div>
            <div className="ticket-scan-hint">Quét mã QR tại cổng soát vé vào rạp</div>
            <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', color: 'var(--gold, #e5a93c)' }}>
              {activeTicket?.seatCode || 'SEAT'} • {activeTicket?.ticketCode?.split('-').slice(-1)[0] || ''}
            </div>
            <div className="ticket-security-pill">
              <ShieldCheck size={13} />
              <span>Chữ ký số HMAC-SHA256</span>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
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
          >
            <Printer size={18} />
            <span>In vé</span>
          </button>
        </div>
      </div>
    </div>
  )
}
