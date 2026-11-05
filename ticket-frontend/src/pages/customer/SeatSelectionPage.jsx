import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ticketingService } from '../../services/ticketingService'
import { CINEMAS, vnd, fmtDate } from '../../services/mockData'

export function SeatSelectionPage() {
  const { showtimeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [seatMap, setSeatMap] = useState(location.state?.seatMap || null)
  const [selectedSeats, setSelectedSeats] = useState(location.state?.selectedSeats || [])
  const [isLoading, setIsLoading] = useState(!location.state?.seatMap)
  const [toastMessage, setToastMessage] = useState('')

  const currentCinema = CINEMAS[0]
  const MAX_SEATS = 8

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  useEffect(() => {
    if (!showtimeId) {
      navigate('/')
      return
    }

    let isMounted = true

    ticketingService
      .getShowtimeSeatMap(showtimeId)
      .then((data) => {
        if (isMounted) {
          setSeatMap(data)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error('Failed to load seat map:', err)
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [showtimeId, navigate])

  const handleToggleSeat = (seat) => {
    if (seat.status === 'BOOKED' || seat.status === 'BLOCKED') return

    const isAlreadySelected = selectedSeats.some((s) => s.id === seat.id)

    if (isAlreadySelected) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id))
    } else {
      if (selectedSeats.length >= MAX_SEATS) {
        showToast(`Bạn chỉ có thể chọn tối đa ${MAX_SEATS} ghế trong một lần đặt.`)
        return
      }
      setSelectedSeats((prev) => [...prev, seat])
    }
  }

  // Calculate total seat cost
  const totalSeatAmount = selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0)

  // Group seats by row for grid rendering
  const seatsByRow = seatMap?.seats
    ? seatMap.seats.reduce((acc, seat) => {
        if (!acc[seat.seatRow]) acc[seat.seatRow] = []
        acc[seat.seatRow].push(seat)
        return acc
      }, {})
    : {}

  const sortedRows = Object.keys(seatsByRow).sort()

  const handleProceedToFnb = () => {
    if (selectedSeats.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 ghế để tiếp tục.')
      return
    }

    navigate(`/booking/${showtimeId}/fnb`, {
      state: {
        showtimeId,
        seatMap,
        selectedSeats,
        totalSeatAmount
      }
    })
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #0b0d13)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar Header */}
      <header
        style={{
          borderBottom: '1px solid var(--line)',
          background: 'rgba(15, 18, 26, 0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          padding: '14px 0'
        }}
      >
        <div className="wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/')}
              style={{ gap: 6, color: 'var(--muted)' }}
            >
              <Icon name="chevron-left" />
              <span>Quay lại</span>
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>
                  {seatMap?.movieTitle || 'Đang tải thông tin phim...'}
                </h1>
                {seatMap?.ageRating && (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: 'rgba(239, 68, 68, 0.15)',
                      color: '#f87171',
                      border: '1px solid rgba(239, 68, 68, 0.3)'
                    }}
                  >
                    {seatMap.ageRating}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{currentCinema.name}</span>
                <span>&bull;</span>
                <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{seatMap?.roomName || 'Phòng chiếu'}</span>
                <span>&bull;</span>
                <span>
                  {seatMap?.startTime
                    ? fmtDate(new Date(seatMap.startTime), { hour: '2-digit', minute: '2-digit', weekday: 'short', day: '2-digit', month: '2-digit' })
                    : 'Hôm nay'}
                </span>
              </div>
            </div>
          </div>

          {/* Stepper Navigation */}
          <div className="hide-m" style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
            <span style={{ color: 'var(--gold)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--gold)', color: '#000', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>
                1
              </span>
              Chọn ghế
            </span>
            <span style={{ color: 'var(--muted)', opacity: 0.5 }}>&rarr;</span>
            <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255, 255, 255, 0.08)', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                2
              </span>
              Bắp nước
            </span>
            <span style={{ color: 'var(--muted)', opacity: 0.5 }}>&rarr;</span>
            <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255, 255, 255, 0.08)', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                3
              </span>
              Thanh toán
            </span>
          </div>

          <div className="hide-m">
            <Link to="/" className="logo" style={{ fontSize: 20 }}>
              <span className="logo-mark" aria-hidden="true" />
              Cinem
            </Link>
          </div>
        </div>
      </header>

      {/* Main Seat Map Area */}
      <main style={{ flex: 1, padding: '36px 0 140px', overflowX: 'hidden' }}>
        <div className="wrap" style={{ maxWidth: 960, margin: '0 auto', textAlign: 'center' }}>
          {isLoading ? (
            <div style={{ padding: '80px 0', color: 'var(--muted)', fontSize: 15 }}>
              <Icon name="clock" style={{ width: 28, height: 28, marginBottom: 12, animation: 'spin 2s linear infinite' }} />
              <div>Đang tải sơ đồ phòng chiếu & ma trận ghế thời gian thực...</div>
            </div>
          ) : (
            <>
              {/* Screen graphic */}
              <div style={{ marginBottom: 46 }}>
                <div
                  style={{
                    height: 5,
                    maxWidth: 680,
                    margin: '0 auto',
                    borderRadius: '50%',
                    background: 'linear-gradient(90deg, transparent 0%, rgba(229, 169, 60, 0.9) 50%, transparent 100%)',
                    boxShadow: '0 4px 28px rgba(229, 169, 60, 0.75), 0 0 12px rgba(255, 255, 255, 0.4)'
                  }}
                />
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '0.2em',
                    color: 'var(--muted)',
                    textTransform: 'uppercase',
                    marginTop: 10
                  }}
                >
                  MÀN HÌNH CHÍNH (SCREEN)
                </div>
              </div>

              {/* Seat Matrix Grid */}
              <div
                style={{
                  display: 'inline-flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: '24px 28px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderRadius: 20,
                  border: '1px solid var(--line)',
                  boxShadow: '0 20px 48px rgba(0, 0, 0, 0.4)'
                }}
              >
                {sortedRows.map((rowName) => {
                  const rowSeats = seatsByRow[rowName] || []
                  return (
                    <div key={rowName} style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                      {/* Left row indicator */}
                      <span
                        style={{
                          width: 24,
                          fontSize: 13,
                          fontWeight: 700,
                          color: 'var(--muted)',
                          userSelect: 'none'
                        }}
                      >
                        {rowName}
                      </span>

                      {/* Seats in row */}
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {rowSeats.map((seat) => {
                          const isSelected = selectedSeats.some((s) => s.id === seat.id)
                          const isBooked = seat.status === 'BOOKED'
                          const isVip = seat.seatType === 'VIP'
                          const isSweetbox = seat.seatType === 'SWEETBOX'

                          // Dynamic styling based on status and type
                          let bgColor = 'rgba(255, 255, 255, 0.05)'
                          let borderColor = 'rgba(255, 255, 255, 0.16)'
                          let textColor = 'var(--text)'
                          let cursor = 'pointer'
                          let boxShadow = 'none'

                          if (isBooked) {
                            bgColor = 'rgba(255, 255, 255, 0.02)'
                            borderColor = 'rgba(255, 255, 255, 0.04)'
                            textColor = 'rgba(255, 255, 255, 0.2)'
                            cursor = 'not-allowed'
                          } else if (isSelected) {
                            bgColor = 'var(--gold)'
                            borderColor = 'var(--gold)'
                            textColor = '#000'
                            boxShadow = '0 0 16px rgba(229, 169, 60, 0.65)'
                          } else if (isSweetbox) {
                            bgColor = 'rgba(236, 72, 153, 0.12)'
                            borderColor = 'rgba(236, 72, 153, 0.45)'
                            textColor = '#f472b6'
                          } else if (isVip) {
                            bgColor = 'rgba(229, 169, 60, 0.12)'
                            borderColor = 'rgba(229, 169, 60, 0.45)'
                            textColor = 'var(--gold)'
                          }

                          return (
                            <button
                              key={seat.id}
                              type="button"
                              onClick={() => handleToggleSeat(seat)}
                              disabled={isBooked}
                              title={`${seat.seatCode} • ${seat.seatType} • ${vnd(seat.price)}`}
                              aria-label={`Ghế ${seat.seatCode}, loại ${seat.seatType}, giá ${seat.price} đồng`}
                              style={{
                                width: isSweetbox ? 60 : 38,
                                height: 36,
                                borderRadius: isSweetbox ? '10px 10px 6px 6px' : '8px 8px 5px 5px',
                                border: `1.5px solid ${borderColor}`,
                                background: bgColor,
                                color: textColor,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor,
                                boxShadow,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                                transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                                padding: 0
                              }}
                            >
                              {isBooked ? '✕' : seat.seatCode}
                            </button>
                          )
                        })}
                      </div>

                      {/* Right row indicator */}
                      <span
                        style={{
                          width: 24,
                          fontSize: 13,
                          fontWeight: 700,
                          color: 'var(--muted)',
                          userSelect: 'none'
                        }}
                      >
                        {rowName}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Seat Legend */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 22,
                  marginTop: 34,
                  fontSize: 13,
                  color: 'var(--muted)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.16)' }} />
                  <span>Ghế thường (Standard)</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(229, 169, 60, 0.15)', border: '1px solid var(--gold)' }} />
                  <span style={{ color: 'var(--gold)' }}>Ghế VIP</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 28, height: 18, borderRadius: 4, background: 'rgba(236, 72, 153, 0.15)', border: '1px solid #f472b6' }} />
                  <span style={{ color: '#f472b6' }}>Ghế đôi (Sweetbox)</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'var(--gold)', border: '1px solid var(--gold)' }} />
                  <span style={{ color: 'var(--text)', fontWeight: 600 }}>Đang chọn</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.06)', color: 'rgba(255, 255, 255, 0.2)', fontSize: 10, display: 'grid', placeItems: 'center' }}>
                    ✕
                  </div>
                  <span>Đã bán</span>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Floating Bottom Booking Summary Bar */}
      <footer
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(15, 18, 26, 0.94)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop: '1px solid var(--line)',
          boxShadow: '0 -12px 36px rgba(0, 0, 0, 0.5)',
          padding: '14px 0',
          zIndex: 100
        }}
      >
        <div className="wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          {/* Selected seats info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {seatMap?.moviePoster && (
              <img
                src={seatMap.moviePoster}
                alt=""
                style={{ width: 44, height: 58, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--line)' }}
              />
            )}
            <div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                Ghế đã chọn ({selectedSeats.length}/{MAX_SEATS}):
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: selectedSeats.length > 0 ? 'var(--gold)' : 'var(--muted)', marginTop: 2 }}>
                {selectedSeats.length > 0
                  ? selectedSeats.map((s) => s.seatCode).join(', ')
                  : 'Vui lòng chọn ghế trên sơ đồ'}
              </div>
            </div>
          </div>

          {/* Price & Action button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Tổng tạm tính vé:</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--gold)', fontFeatureSettings: "'tnum' on" }}>
                {vnd(totalSeatAmount)}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-gold"
              onClick={handleProceedToFnb}
              disabled={selectedSeats.length === 0}
              style={{
                padding: '0 24px',
                height: 48,
                fontSize: 15,
                fontWeight: 700,
                borderRadius: 12,
                boxShadow: selectedSeats.length > 0 ? '0 4px 20px rgba(229, 169, 60, 0.35)' : 'none',
                gap: 8
              }}
            >
              <span>Tiếp tục: Chọn bắp nước</span>
              <Icon name="arrow-right" />
            </button>
          </div>
        </div>
      </footer>

      <Toast message={toastMessage} />
    </div>
  )
}
