import { useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Ticket,
  Film,
  Calendar,
  Clock,
  MapPin,
  Popcorn,
  Star,
  ArrowRight,
  AlertCircle
} from 'lucide-react'
import { CustomerLayout } from '../../components/layout/CustomerLayout'
import { TicketStub } from '../../components/ticket/TicketStub'
import { Pagination } from '../../components/common/Pagination'
import { ErrorState } from '../../components/common/StateViews'
import { useAuth } from '../../hooks/useAuth'
import { useQuery } from '../../hooks/useQuery'
import { ticketService } from '../../services/ticketService'
import '../../styles/ticket-stub.css'

const STATUS_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'UPCOMING', label: 'Chưa xem' },
  { id: 'WATCHED', label: 'Đã xem' },
  { id: 'CANCELLED', label: 'Đã hủy' }
]

export function BookingHistoryPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('ALL')
  const [page, setPage] = useState(1)
  const [selectedOrderForStub, setSelectedOrderForStub] = useState(null)

  // Fetch orders based on active tab and page
  const fetchOrders = useCallback(
    () => ticketService.getMyOrders({ page, limit: 8, status: activeTab }),
    [page, activeTab]
  )

  const { data, loading, error, reload } = useQuery(fetchOrders, {
    enabled: isAuthenticated
  })

  const orders = data?.items || []
  const totalPages = data?.totalPages || 0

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
    const vStatus = order.viewingStatus || (order.status === 'PAID' ? 'UPCOMING' : 'CANCELLED')
    switch (vStatus) {
      case 'CANCELLED':
        return <span className="status-badge cancelled">Đã hủy</span>
      case 'WATCHED':
        return <span className="status-badge watched">Đã xem</span>
      case 'UPCOMING':
      default:
        return <span className="status-badge upcoming">Chưa xem</span>
    }
  }

  return (
    <CustomerLayout>
      <div className="wrap history-page">
        {/* Header */}
        <div className="history-header">
          <h1 className="history-title">
            <Ticket size={32} style={{ color: 'var(--gold, #e5a93c)' }} />
            Vé Của Tôi & Lịch Sử Đặt Vé
          </h1>
          <p className="history-subtitle">
            Quản lý các vé điện tử đã mua, tải vé offline và đánh giá phim sau khi xem tại rạp.
          </p>
        </div>

        {!isAuthenticated ? (
          <div className="state-box" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <AlertCircle size={44} style={{ color: 'var(--gold, #e5a93c)', marginBottom: 16 }} />
            <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Vui lòng đăng nhập để xem vé</h2>
            <p style={{ color: 'var(--muted, #94a3b8)', marginBottom: 20 }}>
              Đăng nhập tài khoản Cinem để tra cứu toàn bộ lịch sử mua vé và mã QR soát vé tại rạp.
            </p>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => navigate('/auth/login')}
            >
              Đăng nhập ngay
            </button>
          </div>
        ) : (
          <>
            {/* Filter Tabs */}
            <div className="history-tabs">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`history-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(tab.id)
                    setPage(1)
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Error View */}
            {error && (
              <ErrorState
                message="Không thể tải lịch sử đơn vé. Vui lòng kiểm tra lại kết nối mạng."
                onRetry={reload}
              />
            )}

            {/* Loading Indicator */}
            {loading && (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--muted, #94a3b8)' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 8 }}>Đang tải danh sách vé...</div>
              </div>
            )}

            {/* Orders List */}
            {!loading && !error && orders.length === 0 && (
              <div className="state-box" style={{ textAlign: 'center', padding: '50px 20px' }}>
                <Film size={48} style={{ color: 'var(--muted, #94a3b8)', opacity: 0.5, marginBottom: 16 }} />
                <h3 style={{ fontSize: '1.2rem', marginBottom: 8 }}>Chưa có đơn vé nào trong danh mục này</h3>
                <p style={{ color: 'var(--muted, #94a3b8)', marginBottom: 20 }}>
                  Bạn chưa có vé nào thuộc trạng thái này. Khám phá ngay các bộ phim bom tấn đang chiếu tại rạp!
                </p>
                <Link to="/movies" className="btn btn-gold">
                  Khám phá phim ngay
                </Link>
              </div>
            )}

            {!loading && !error && orders.length > 0 && (
              <div className="orders-list">
                {orders.map((order) => {
                  const movie = order.movie || {}
                  const showtime = order.showtime || {}
                  const tickets = order.tickets || []
                  const isWatched = order.viewingStatus === 'WATCHED'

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
                          <span className="status-badge paid">{order.status}</span>
                          {getViewingBadge(order)}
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
                            <span className="ticket-tag age">{movie.ageRating || 'P'}</span>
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
                            <span style={{ fontSize: '0.8rem', color: 'var(--muted, #94a3b8)', marginRight: 6 }}>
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

                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() => setSelectedOrderForStub(order)}
                            style={{ gap: 6, fontWeight: 700 }}
                          >
                            <Ticket size={16} />
                            <span>Xem vé điện tử</span>
                          </button>

                          {/* UC09 Verified Review shortcut for watched movies */}
                          {isWatched && movie.id && (
                            <Link
                              to={`/movies/${movie.id}#reviews-section`}
                              className="btn btn-ghost btn-sm"
                              style={{ gap: 6, fontSize: '0.82rem', color: '#38bdf8' }}
                            >
                              <Star size={14} style={{ color: '#38bdf8' }} />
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
                      page={page}
                      totalPages={totalPages}
                      onChange={(newPage) => setPage(newPage)}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Modal Ticket Stub */}
        {selectedOrderForStub && (
          <TicketStub
            order={selectedOrderForStub}
            onClose={() => setSelectedOrderForStub(null)}
          />
        )}
      </div>
    </CustomerLayout>
  )
}
