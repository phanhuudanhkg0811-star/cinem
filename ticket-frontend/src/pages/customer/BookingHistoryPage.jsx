import { useState, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Ticket,
  Film,
  Calendar,
  Clock,
  MapPin,
  Popcorn,
  Star,
  ArrowRight,
  AlertCircle,
  Search
} from 'lucide-react'
import { CustomerLayout } from '../../components/layout/CustomerLayout'
import { TicketStub } from '../../components/ticket/TicketStub'
import { FnbReceiptModal } from '../../components/ticket/FnbReceiptModal'
import { GuestOrderLookupModal } from '../../components/ticket/GuestOrderLookupModal'
import { Pagination } from '../../components/common/Pagination'
import { ErrorState } from '../../components/common/StateViews'
import { useAuth } from '../../hooks/useAuth'
import { useQuery } from '../../hooks/useQuery'
import { displayableTickets, paymentLabel } from '../../utils/ticketPresentation'
import { isCancelled, isFulfilled } from '../../utils/fnbHandover'
import { ticketService } from '../../services/ticketService'
import { fnbService } from '../../services/fnbService'
import '../../styles/ticket-stub.css'

const TICKET_STATUS_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'UPCOMING', label: 'Chưa xem' },
  { id: 'WATCHED', label: 'Đã xem' },
  { id: 'CANCELLED', label: 'Đã hủy' }
]

const FNB_STATUS_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'PENDING', label: 'Chờ nhận món' },
  { id: 'FULFILLED', label: 'Đã nhận món' },
  { id: 'CANCELLED', label: 'Đã hủy' }
]

export function BookingHistoryPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const mainCategory = searchParams.get('tab') === 'fnb' ? 'fnb' : 'tickets'

  // Ticket states
  const [ticketTab, setTicketTab] = useState('ALL')
  const [ticketPage, setTicketPage] = useState(1)
  const [selectedOrderForStub, setSelectedOrderForStub] = useState(null)

  // F&B states
  const [fnbTab, setFnbTab] = useState('ALL')
  const [selectedFnbForReceipt, setSelectedFnbForReceipt] = useState(null)

  // Guest lookup modal
  const [showLookupModal, setShowLookupModal] = useState(false)

  // 1. Fetch ticket orders
  const fetchTicketOrders = useCallback(
    () => ticketService.getMyOrders({ page: ticketPage, limit: 8, status: ticketTab }),
    [ticketPage, ticketTab]
  )
  const {
    data: ticketData,
    loading: ticketLoading,
    error: ticketError,
    reload: reloadTickets
  } = useQuery(fetchTicketOrders, {
    enabled: isAuthenticated && mainCategory === 'tickets'
  })

  // 2. Fetch F&B orders
  const fetchFnbOrders = useCallback(
    () => fnbService.getMyOrders(fnbTab),
    [fnbTab]
  )
  const {
    data: fnbOrdersList,
    loading: fnbLoading,
    error: fnbError,
    reload: reloadFnb
  } = useQuery(fetchFnbOrders, {
    enabled: isAuthenticated && mainCategory === 'fnb'
  })

  const ticketOrders = ticketData?.items || []
  const totalPages = ticketData?.totalPages || 0
  const fnbOrders = fnbOrdersList || []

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

  const formatShowtimeRange = (startIso, endIso) => {
    if (!startIso) return ''
    try {
      const s = new Date(startIso)
      const dateStr = s.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
      const startTime = s.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
      let endTime = ''
      if (endIso) {
        const e = new Date(endIso)
        endTime = ' - ' + e.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
      }
      return `${dateStr} • ${startTime}${endTime}`
    } catch {
      return startIso
    }
  }

  const getViewingBadge = (order) => {
    switch (order.viewingStatus) {
      case 'CANCELLED':
        return <span className="status-badge cancelled">Đã hủy</span>
      case 'WATCHED':
        return <span className="status-badge watched">Đã xem</span>
      case 'UPCOMING':
      default:
        return <span className="status-badge upcoming">Chưa xem</span>
    }
  }

  const handleCategorySwitch = (cat) => {
    setSearchParams(cat === 'fnb' ? { tab: 'fnb' } : {})
  }

  return (
    <CustomerLayout>
      <div className="wrap history-page">
        {/* Header & Guest Lookup Button */}
        <div className="history-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="history-title">
              {mainCategory === 'fnb' ? (
                <Popcorn size={32} style={{ color: 'var(--gold, #e5a93c)' }} />
              ) : (
                <Ticket size={32} style={{ color: 'var(--gold, #e5a93c)' }} />
              )}
              {mainCategory === 'fnb' ? 'Lịch Sử Đơn Bắp Nước' : 'Vé Của Tôi & Lịch Sử Đặt Vé'}
            </h1>
            <p className="history-subtitle">
              {mainCategory === 'fnb'
                ? 'Quản lý các đơn bắp nước đã mua độc lập, mã nhận món tại quầy Concession và tải phiếu nhận món.'
                : 'Quản lý các vé điện tử đã mua, xuất cuống vé in ấn/PDF và đánh giá phim sau khi xem.'}
            </p>
          </div>

          <button
            type="button"
            className="lookup-trigger-btn"
            onClick={() => setShowLookupModal(true)}
            title="Tra cứu nhanh vé xem phim hoặc đơn bắp nước dành cho khách vãng lai"
          >
            <Search size={16} />
            <span>Tra cứu đơn khách &amp; bắp nước</span>
          </button>
        </div>

        {/* Main Category Tabs Switcher */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginBottom: 24,
            borderBottom: '1px solid var(--line)',
            paddingBottom: 12
          }}
        >
          <button
            type="button"
            onClick={() => handleCategorySwitch('tickets')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 20px',
              borderRadius: 8,
              border: 'none',
              background: mainCategory === 'tickets' ? 'var(--gold, #e5a93c)' : 'var(--elev)',
              color: mainCategory === 'tickets' ? '#0f172a' : 'var(--muted)',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <Ticket size={18} />
            <span>Vé Xem Phim</span>
          </button>

          <button
            type="button"
            onClick={() => handleCategorySwitch('fnb')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 20px',
              borderRadius: 8,
              border: 'none',
              background: mainCategory === 'fnb' ? 'var(--gold, #e5a93c)' : 'var(--elev)',
              color: mainCategory === 'fnb' ? '#0f172a' : 'var(--muted)',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <Popcorn size={18} />
            <span>Đơn Bắp Nước</span>
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="state-box" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <AlertCircle size={44} style={{ color: 'var(--gold, #e5a93c)', marginBottom: 16 }} />
            <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Vui lòng đăng nhập để xem lịch sử</h2>
            <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
              Đăng nhập tài khoản Cinem để quản lý toàn bộ vé điện tử và đơn bắp nước đã mua.
              <br />
              Nếu bạn đã đặt mua dưới dạng <strong>Khách vãng lai</strong>, hãy sử dụng tính năng tra cứu nhanh bên dưới.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => navigate('/auth/login')}
              >
                Đăng nhập ngay
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowLookupModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Search size={16} />
                <span>Tra cứu đơn hàng khách</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ================= TAB 1: VÉ XEM PHIM ================= */}
            {mainCategory === 'tickets' && (
              <>
                {/* Filter Tabs */}
                <div className="history-tabs">
                  {TICKET_STATUS_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`history-tab-btn ${ticketTab === tab.id ? 'active' : ''}`}
                      onClick={() => {
                        setTicketTab(tab.id)
                        setTicketPage(1)
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Error View */}
                {ticketError && (
                  <ErrorState
                    message="Không thể tải lịch sử đơn vé. Vui lòng kiểm tra lại kết nối mạng."
                    onRetry={reloadTickets}
                  />
                )}

                {/* Loading Indicator */}
                {ticketLoading && (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Đang tải danh sách vé...</div>
                  </div>
                )}

                {/* Orders List */}
                {!ticketLoading && !ticketError && ticketOrders.length === 0 && (
                  <div className="state-box" style={{ textAlign: 'center', padding: '50px 20px' }}>
                    <Film size={48} style={{ color: 'var(--muted)', opacity: 0.5, marginBottom: 16 }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>Chưa có đơn vé nào trong danh mục này</h3>
                    <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
                      Bạn chưa có vé nào thuộc trạng thái này. Khám phá ngay các bộ phim bom tấn đang chiếu tại rạp!
                    </p>
                    <Link to="/movies" className="btn btn-gold">
                      Khám phá phim ngay
                    </Link>
                  </div>
                )}

                {!ticketLoading && !ticketError && ticketOrders.length > 0 && (
                  <div className="orders-list">
                    {ticketOrders.map((order) => {
                      const movie = order.movie || {}
                      const showtime = order.showtime || {}
                      const tickets = Array.isArray(order.tickets) ? order.tickets.filter(Boolean) : []
                      const canViewTicket = displayableTickets(order).length > 0
                      const isWatched = canViewTicket && order.viewingStatus === 'WATCHED'
                      const paymentClass = order.status === 'PAID'
                        ? 'paid'
                        : order.status === 'PENDING_PAYMENT' ? 'upcoming' : 'cancelled'

                      return (
                        <div key={order.orderId || order.orderCode} className="order-card">
                          {/* Card Header */}
                          <div className="order-card-header">
                            <div className="order-code-group">
                              <span className="order-code">{order.orderCode}</span>
                              <span className="order-date">
                                <Calendar size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                                {formatDateTime(order.createdAt)}
                              </span>
                            </div>
                            <div className="order-badges">
                              <span className={`status-badge ${paymentClass}`}>{paymentLabel(order.status)}</span>
                              {canViewTicket && getViewingBadge(order)}
                            </div>
                          </div>

                          {/* Card Body */}
                          <div className="order-card-body">
                            {/* Movie Poster */}
                            <img
                              src={movie.posterUrl || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400'}
                              alt={movie.title || 'Phim'}
                              className="order-poster"
                              onError={(e) => {
                                e.target.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400'
                              }}
                            />

                            {/* Movie Info */}
                            <div className="order-movie-info">
                              <h3>{movie.title || 'Phim điện ảnh'}</h3>

                              <div className="ticket-badges-row" style={{ marginBottom: 8 }}>
                                <span className="ticket-tag format">{movie.format || '2D'}</span>
                                <span className={`ticket-tag-age age-${movie.ageRating || 'P'}`}>{movie.ageRating || 'P'}</span>
                                {movie.durationMinutes > 0 && (
                                  <span className="ticket-tag lang">{movie.durationMinutes} phút</span>
                                )}
                              </div>

                              <div className="order-meta-grid">
                                <div className="order-meta-item">
                                  <MapPin size={15} style={{ color: 'var(--gold, #e5a93c)' }} />
                                  <span>Phòng: <strong>{showtime.roomName || 'Cinema Room'}</strong></span>
                                </div>
                                <div className="order-meta-item">
                                  <Clock size={15} style={{ color: 'var(--gold, #e5a93c)' }} />
                                  <span>{formatShowtimeRange(showtime.startTime, showtime.endTime)}</span>
                                </div>
                              </div>

                              {/* Seats list */}
                              <div style={{ marginTop: 12 }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginRight: 6 }}>
                                  Ghế ngồi ({tickets.length} vé):
                                </span>
                                <div className="seats-badge-list" style={{ display: 'inline-flex' }}>
                                  {tickets.map((t) => (
                                    <span key={t.ticketUuid || t.seatCode} className="seat-pill">
                                      {t.seatCode}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* F&B summary */}
                              {order.fnbSummary && (
                                <div className="fnb-summary-text">
                                  <Popcorn size={15} />
                                  <span>{order.fnbSummary}</span>
                                </div>
                              )}
                            </div>

                            {/* Order Actions & Price */}
                            <div className="order-card-actions">
                              <div className="order-total-price">
                                {formatPrice(order.totalAmount)}
                              </div>

                              {canViewTicket ? (
                                <button
                                  type="button"
                                  className="btn btn-gold btn-sm"
                                  onClick={() => setSelectedOrderForStub({ order })}
                                  style={{ gap: 6, fontWeight: 700 }}
                                >
                                  <Ticket size={16} />
                                  <span>Xem vé điện tử</span>
                                </button>
                              ) : order.status === 'PAID' && (
                                <span>Chưa có vé điện tử khả dụng</span>
                              )}

                              {/* UC09 Verified Review shortcut for watched movies */}
                              {isWatched && movie.id && (
                                <Link
                                  to={`/movies/${movie.id}#reviews-section`}
                                  className="btn btn-ghost btn-sm"
                                  style={{ gap: 6, fontSize: '0.82rem', color: 'var(--ink-sky)' }}
                                >
                                  <Star size={14} style={{ color: 'var(--ink-sky)' }} />
                                  <span>Đánh giá phim</span>
                                  <ArrowRight size={13} />
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
                        <Pagination
                          page={ticketPage}
                          totalPages={totalPages}
                          onChange={(newPage) => setTicketPage(newPage)}
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* ================= TAB 2: ĐƠN BẮP NƯỚC ================= */}
            {mainCategory === 'fnb' && (
              <>
                {/* F&B Filter Tabs */}
                <div className="history-tabs">
                  {FNB_STATUS_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`history-tab-btn ${fnbTab === tab.id ? 'active' : ''}`}
                      onClick={() => setFnbTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Error View */}
                {fnbError && (
                  <ErrorState
                    message="Không thể tải lịch sử đơn bắp nước. Vui lòng kiểm tra lại kết nối mạng."
                    onRetry={reloadFnb}
                  />
                )}

                {/* Loading Indicator */}
                {fnbLoading && (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted)' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Đang tải danh sách đơn bắp nước...</div>
                  </div>
                )}

                {/* Empty State */}
                {!fnbLoading && !fnbError && fnbOrders.length === 0 && (
                  <div className="state-box" style={{ textAlign: 'center', padding: '50px 20px' }}>
                    <Popcorn size={48} style={{ color: 'var(--muted)', opacity: 0.5, marginBottom: 16 }} />
                    <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>Chưa có đơn bắp nước nào</h3>
                    <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
                      Bạn chưa có đơn bắp nước nào trong mục này. Hãy thưởng thức các combo bắp nước thơm ngon khi xem phim nhé!
                    </p>
                  </div>
                )}

                {/* F&B Orders List */}
                {!fnbLoading && !fnbError && fnbOrders.length > 0 && (
                  <div className="orders-list">
                    {fnbOrders.map((order) => {
                      const cancelled = isCancelled(order)
                      const items = order.items || []

                      return (
                        <div key={order.id || order.posReceiptCode} className="order-card">
                          {/* Card Header */}
                          <div className="order-card-header">
                            <div className="order-code-group">
                              <span className="order-code" style={{ fontFamily: 'monospace', color: 'var(--ink-amber-bright)', letterSpacing: '1px' }}>
                                {order.posReceiptCode}
                              </span>
                              <span className="order-date">
                                <Calendar size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                                {formatDateTime(order.createdAt)}
                              </span>
                            </div>
                            <div className="order-badges">
                              {cancelled ? (
                                <span className="status-badge cancelled">Đã hủy</span>
                              ) : isFulfilled(order) ? (
                                <span className="status-badge" style={{ background: 'rgba(34, 197, 94, 0.2)', color: 'var(--ink-green)', border: '1px solid rgba(34, 197, 94, 0.4)' }}>
                                  Đã nhận món
                                </span>
                              ) : (
                                <span className="status-badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: 'var(--ink-amber-bright)', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                                  Chờ nhận tại quầy
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Card Body */}
                          <div className="order-card-body" style={{ alignItems: 'center' }}>
                            <div
                              style={{
                                width: 80,
                                height: 80,
                                borderRadius: 12,
                                background: 'var(--elev)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              <Popcorn size={40} style={{ color: 'var(--gold)' }} />
                            </div>

                            <div className="order-movie-info" style={{ flex: 1 }}>
                              <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem' }}>
                                Đơn bắp nước #{order.posReceiptCode}
                              </h3>

                              {/* Items preview list */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                                {items.map((it, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      background: 'var(--elev)',
                                      color: 'var(--text)',
                                      padding: '3px 10px',
                                      borderRadius: 6,
                                      fontSize: '0.82rem'
                                    }}
                                  >
                                    {it.itemName} <strong style={{ color: 'var(--ink-amber-bright)' }}>x{it.quantity}</strong>
                                  </span>
                                ))}
                              </div>

                              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                                Phương thức thanh toán: <strong style={{ color: 'var(--text)' }}>{order.paymentMethod || 'MOMO'}</strong>
                              </div>
                            </div>

                            {/* Actions & Total */}
                            <div className="order-card-actions">
                              <div className="order-total-price">
                                {formatPrice(order.totalAmount)}
                              </div>

                              {!cancelled && (
                                <button
                                  type="button"
                                  className="btn btn-gold btn-sm"
                                  onClick={() => setSelectedFnbForReceipt(order)}
                                  style={{ gap: 6, fontWeight: 700 }}
                                >
                                  <Popcorn size={16} />
                                  <span>Xem mã nhận món &amp; QR</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* Modal Ticket Stub (Vé Xem Phim) */}
        {selectedOrderForStub && (
          <TicketStub
            order={selectedOrderForStub.order}
            isGuest={selectedOrderForStub.isGuest}
            onClose={() => setSelectedOrderForStub(null)}
          />
        )}

        {/* Modal F&B Receipt (Phiếu Nhận Bắp Nước) */}
        {selectedFnbForReceipt && (
          <FnbReceiptModal
            order={selectedFnbForReceipt}
            onClose={() => setSelectedFnbForReceipt(null)}
          />
        )}

        {/* Modal Tra Cứu Khách (Guest Lookup) */}
        {showLookupModal && (
          <GuestOrderLookupModal
            onClose={() => setShowLookupModal(false)}
            onFoundFnbOrder={(fnbOrder) => setSelectedFnbForReceipt(fnbOrder)}
            onFoundBookingOrder={(order) => setSelectedOrderForStub({ order, isGuest: true })}
          />
        )}
      </div>
    </CustomerLayout>
  )
}
