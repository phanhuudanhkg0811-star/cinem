import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ticketingService } from '../../services/ticketingService'
import { CINEMAS, vnd, fmtDate } from '../../services/mockData'
import { getClientToken } from '../../utils/sessionToken'

const SEAT_MAP_ERROR = 'Không tải được sơ đồ ghế. Kiểm tra kết nối rồi thử lại.'

function parseExpiry(value) {
  const epochMs = typeof value === 'number' ? value : Date.parse(value)
  return Number.isFinite(epochMs) && epochMs > 0 ? epochMs : null
}

export function SeatSelectionPage() {
  const { showtimeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const clientToken = useMemo(() => getClientToken(), [])
  const returnTo =
    typeof location.state?.returnTo === 'string' &&
    location.state.returnTo.startsWith('/') &&
    !location.state.returnTo.startsWith('//')
      ? location.state.returnTo
      : '/'

  const [seatMap, setSeatMap] = useState(location.state?.seatMap || null)
  const [selectedSeats, setSelectedSeats] = useState(location.state?.selectedSeats || [])
  const [lockExpiresAt, setLockExpiresAt] = useState(() => parseExpiry(location.state?.lockExpiresAt))
  const [remainingSeconds, setRemainingSeconds] = useState(null)
  const [isTimeoutModalOpen, setIsTimeoutModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [seatMapError, setSeatMapError] = useState('')
  const mapRequestId = useRef({ id: 0 })
  const seatMutation = useRef(false)
  const [lockingSeatId, setLockingSeatId] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  // Group booking allocation states (UC08)
  const [isGroupPanelOpen, setIsGroupPanelOpen] = useState(false)
  const [groupSize, setGroupSize] = useState(4)
  const [preferredSeatType, setPreferredSeatType] = useState('ANY')
  const [isAllocating, setIsAllocating] = useState(false)

  const currentCinema = CINEMAS[0]
  const MAX_SEATS = 8

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3500)
  }

  // The same server snapshot is used on mount, retry and polling. Drop a
  // stale read after a newer request or a seat operation has started.
  const refreshSeatMap = useCallback(async (showSpinner = false) => {
    if (seatMutation.current) return
    const requestId = ++mapRequestId.current.id
    if (showSpinner) setIsLoading(true)
    try {
      const data = await ticketingService.getShowtimeSeatMap(showtimeId, clientToken)
      if (requestId !== mapRequestId.current.id) return
      const owned = data.seats.filter((seat) => seat.status === 'SELECTED')
      setSeatMap(data)
      setSelectedSeats(owned)
      setLockExpiresAt(owned.length > 0 ? parseExpiry(data.lockExpiresAt) : null)
      setSeatMapError('')
    } catch (err) {
      if (requestId === mapRequestId.current.id) {
        setSeatMapError(err?.response?.status === 404
          ? 'Không tìm thấy suất chiếu. Vui lòng quay lại và chọn suất khác.'
          : SEAT_MAP_ERROR)
      }
    } finally {
      if (requestId === mapRequestId.current.id) setIsLoading(false)
    }
  }, [showtimeId, clientToken])

  useEffect(() => {
    if (!showtimeId) {
      navigate('/')
      return
    }
    const requestState = mapRequestId.current
    const initialLoad = setTimeout(() => refreshSeatMap(true), 0)
    const interval = setInterval(refreshSeatMap, 10000)
    return () => {
      requestState.id++
      clearTimeout(initialLoad)
      clearInterval(interval)
    }
  }, [showtimeId, navigate, refreshSeatMap])

  // Countdown timer logic based on lockExpiresAt
  useEffect(() => {
    if (!lockExpiresAt || selectedSeats.length === 0) return

    const updateTimer = () => {
      const millisecondsLeft = lockExpiresAt - Date.now()
      setRemainingSeconds(Math.max(0, Math.ceil(millisecondsLeft / 1000)))

      if (millisecondsLeft <= 0) {
        setIsTimeoutModalOpen(true)
      }
    }

    updateTimer()
    const timerInterval = setInterval(updateTimer, 1000)

    return () => clearInterval(timerInterval)
  }, [lockExpiresAt, selectedSeats.length])

  // Toggle seat selection with Redis Lock API.
  const handleToggleSeat = async (seat) => {
    if (seatMutation.current || seatMapError || seat.status === 'BOOKED' || seat.status === 'BLOCKED' || seat.status === 'HELD') return
    const isAlreadySelected = selectedSeats.some((item) => item.id === seat.id)
    if (!isAlreadySelected && selectedSeats.length >= MAX_SEATS) {
      showToast('Bạn chỉ có thể chọn tối đa 8 ghế trong một lần đặt.')
      return
    }

    seatMutation.current = true
    mapRequestId.current.id++
    setLockingSeatId(seat.id)
    let refreshAfterwards = false

    try {
      if (isAlreadySelected) {
        await ticketingService.unlockSeats(showtimeId, [seat.id], clientToken)
        setSelectedSeats((prev) => prev.filter((item) => item.id !== seat.id))
        setSeatMap((prev) => prev && ({
          ...prev, seats: prev.seats.map((item) => item.id === seat.id ? { ...item, status: 'AVAILABLE' } : item)
        }))
        // If we removed the first seat to expire, the next deadline can change.
        setLockExpiresAt(null)
        refreshAfterwards = selectedSeats.length > 1
      } else {
        const response = await ticketingService.lockSeats(showtimeId, [seat.id], clientToken)
        const expiry = parseExpiry(response.expiresAt)
        setSelectedSeats((prev) => [...prev, seat])
        if (selectedSeats.length === 0) {
          setLockExpiresAt(expiry)
        } else if (expiry && lockExpiresAt) {
          // Existing seats were not extended by locking just this seat.
          setLockExpiresAt(Math.min(lockExpiresAt, expiry))
        } else {
          setLockExpiresAt(null)
          refreshAfterwards = true
        }
        if (!expiry) refreshAfterwards = true
      }
    } catch (err) {
      if (!isAlreadySelected && err?.response?.status === 409) {
        showToast(err.response.data?.message || 'Ghế vừa không còn khả dụng. Vui lòng chọn ghế khác.')
        // Mark a confirmed conflict while waiting for the next server snapshot.
        setSeatMap((prev) => prev && ({
          ...prev, seats: prev.seats.map((item) => item.id === seat.id ? { ...item, status: 'HELD' } : item)
        }))
      } else {
        showToast(isAlreadySelected
          ? 'Chưa thể bỏ giữ ghế. Vui lòng kiểm tra kết nối rồi thử lại.'
          : 'Chưa thể giữ ghế. Vui lòng kiểm tra kết nối rồi thử lại.')
      }
    } finally {
      seatMutation.current = false
      setLockingSeatId(null)
      if (refreshAfterwards) void refreshSeatMap()
    }
  }

  const handleResetAfterTimeout = async () => {
    if (seatMutation.current) return
    seatMutation.current = true
    mapRequestId.current.id++
    try {
      await ticketingService.unlockSeats(showtimeId, null, clientToken)
      setSelectedSeats([])
      setLockExpiresAt(null)
      setRemainingSeconds(null)
    } catch {
      showToast('Chưa thể xác nhận trạng thái ghế. Vui lòng thử lại.')
    } finally {
      seatMutation.current = false
      setIsTimeoutModalOpen(false)
      void refreshSeatMap(true)
    }
  }

  // Handle leaving page
  const handleBack = async () => {
    if (selectedSeats.length > 0) {
      try {
        await ticketingService.unlockSeats(showtimeId, null, clientToken)
      } catch (e) {
        console.warn(e)
      }
    }
    navigate(returnTo)
  }

  // Calculate total seat cost
  const totalSeatAmount = selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0)

  // Format seconds to mm:ss
  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Group seats by row for grid rendering
  const seatsByRow = seatMap?.seats
    ? seatMap.seats.reduce((acc, seat) => {
      if (!acc[seat.seatRow]) acc[seat.seatRow] = []
      acc[seat.seatRow].push(seat)
      return acc
    }, {})
    : {}

  const sortedRows = Object.keys(seatsByRow).sort()

  // Auto-allocate contiguous seats for group (UC08)
  const handleAutoAllocate = async () => {
    if (seatMutation.current || seatMapError) return
    seatMutation.current = true
    mapRequestId.current.id++
    setIsAllocating(true)
    try {
      const res = await ticketingService.autoAllocateSeats(showtimeId, {
        groupSize: Number(groupSize),
        preferredSeatType,
        clientToken,
        autoLock: true
      })

      if (res && res.allocatedSeats && res.allocatedSeats.length > 0) {
        const allocatedIds = new Set(res.allocatedSeats.map((s) => s.id))
        const seatsToRelease = selectedSeats
          .filter((s) => !allocatedIds.has(s.id))
          .map((s) => s.id)

        if (seatsToRelease.length > 0) {
          ticketingService.unlockSeats(showtimeId, seatsToRelease, clientToken).catch(() => { })
        }

        setSelectedSeats(res.allocatedSeats)

        if (res.lockExpiresAt) {
          setLockExpiresAt(new Date(res.lockExpiresAt).getTime())
        }
        if (res.remainingSeconds) {
          setRemainingSeconds(res.remainingSeconds)
        }

        // Cập nhật lại sơ đồ ghế trên client với các ghế đã chọn
        setSeatMap((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            seats: prev.seats.map((s) => {
              if (allocatedIds.has(s.id)) {
                return { ...s, status: 'SELECTED' }
              }
              if (s.status === 'SELECTED' && !allocatedIds.has(s.id)) {
                return { ...s, status: 'AVAILABLE' }
              }
              return s
            })
          }
        })

        showToast(res.message || `Đã tìm và giữ thành công ${res.allocatedSeats.length} ghế liền kề tốt nhất!`)
      } else {
        showToast('Không tìm thấy cụm ghế liền kề phù hợp.')
      }
    } catch (err) {
      console.error('Group allocation error:', err)
      const errorMsg =
        err.response?.data?.message ||
        `Không thể tìm thấy ${groupSize} ghế liền kề phù hợp. Vui lòng thử chọn số lượng khác hoặc đổi loại ghế.`
      showToast(errorMsg)
    } finally {
      seatMutation.current = false
      setIsAllocating(false)
    }
  }

  const canProceed = selectedSeats.length > 0 && selectedSeats.length <= MAX_SEATS && lockExpiresAt && remainingSeconds > 0
    && !isLoading && !seatMapError && !lockingSeatId && !isAllocating

  const handleProceedToFnb = () => {
    if (!canProceed) return

    navigate(`/booking/${showtimeId}/fnb`, {
      state: {
        showtimeId,
        seatMap,
        selectedSeats,
        totalSeatAmount,
        clientToken,
        lockExpiresAt,
        returnTo
      }
    })
  }

  const isWarningTime = remainingSeconds != null && remainingSeconds <= 60 && selectedSeats.length > 0
  const timerLabel = lockExpiresAt && remainingSeconds != null ? formatTimer(remainingSeconds) : '—'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #0b0d13)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar Header */}
      <header className="booking-header">
        <div className="booking-header-wrap">
          <div className="booking-header-left">
            <button
              type="button"
              className="booking-back-btn"
              onClick={handleBack}
              title="Quay lại"
            >
              <Icon name="chevron-left" />
              <span>Quay lại</span>
            </button>

            <div className="booking-movie-meta">
              <div className="booking-movie-title-row">
                <h1 className="booking-movie-title" title={seatMap?.movieTitle || 'Đang tải thông tin phim...'}>
                  {seatMap?.movieTitle || 'Đang tải thông tin phim...'}
                </h1>
                {seatMap?.ageRating && (
                  <span className="booking-age-badge">
                    {seatMap.ageRating}
                  </span>
                )}
              </div>
              <div className="booking-movie-sub-row">
                <span className="booking-cinema-name">{currentCinema.name} &bull;</span>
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

          {/* Stepper Navigation & Countdown Timer */}
          <div className="booking-header-right">
            {selectedSeats.length > 0 && (
              <div className={`booking-timer-pill ${isWarningTime ? 'warning' : 'normal'}`}>
                <Icon name="clock" style={{ width: 15, height: 15 }} />
                <span>
                  <span className="booking-timer-label">Giữ chỗ: </span>
                  <strong>{timerLabel}</strong>
                </span>
              </div>
            )}

            <div className="booking-stepper">
              <span className="booking-step-item" style={{ color: 'var(--gold)', fontWeight: 700 }}>
                <span className="booking-step-num" style={{ background: 'var(--gold)', color: '#000' }}>
                  1
                </span>
                <span>Chọn ghế</span>
              </span>
              <span className="booking-step-arrow">&rarr;</span>
              <span className="booking-step-item" style={{ color: 'var(--muted)' }}>
                <span className="booking-step-num" style={{ background: 'color-mix(in srgb, var(--text) 8%, transparent)', color: 'var(--muted)' }}>
                  2
                </span>
                <span>Bắp nước</span>
              </span>
              <span className="booking-step-arrow">&rarr;</span>
              <span className="booking-step-item" style={{ color: 'var(--muted)' }}>
                <span className="booking-step-num" style={{ background: 'color-mix(in srgb, var(--text) 8%, transparent)', color: 'var(--muted)' }}>
                  3
                </span>
                <span>Thanh toán</span>
              </span>
            </div>

            <Link to="/" className="logo booking-header-logo">
              <span className="logo-mark" aria-hidden="true" />
              Cinem
            </Link>
          </div>
        </div>
      </header>

      {/* Main Seat Map Area */}
      <main className="booking-seat-main">
        <div className="wrap" style={{ maxWidth: 960, margin: '0 auto', textAlign: 'center' }}>
          {isLoading ? (
            <div style={{ padding: '80px 0', color: 'var(--muted)', fontSize: 15 }}>
              <Icon name="clock" style={{ width: 28, height: 28, marginBottom: 12, animation: 'spin 2s linear infinite' }} />
              <div>Đang tải sơ đồ ghế…</div>
            </div>
          ) : seatMapError ? (
            <div className="state-box" role="alert">
              <strong>{seatMapError}</strong>
              <button className="btn btn-gold" type="button" onClick={() => refreshSeatMap(true)}>Thử lại</button>
            </div>
          ) : (
            <>
              {selectedSeats.length > MAX_SEATS && (
                <div className="state-box" role="alert">Vui lòng bỏ chọn bớt ghế để tiếp tục (tối đa {MAX_SEATS} ghế).</div>
              )}
              {selectedSeats.length > 0 && !lockExpiresAt && (
                <div className="state-box" role="alert">
                  <strong>Chưa xác nhận được thời hạn giữ ghế.</strong>
                  <button className="btn btn-ghost" type="button" onClick={() => refreshSeatMap(true)}>Kiểm tra lại</button>
                </div>
              )}
              {/* Group Booking Toolbar & Allocation Panel (UC08) */}
              <div className="booking-group-wrap">
                {!isGroupPanelOpen ? (
                  <button
                    type="button"
                    className="booking-group-trigger"
                    onClick={() => setIsGroupPanelOpen(true)}
                  >
                    <Icon name="users" style={{ width: 18, height: 18, flexShrink: 0 }} />
                    <span>Đặt vé nhóm (2–8 người): Tự động tìm ghế liền kề</span>
                  </button>
                ) : (
                  <div className="booking-group-panel">
                    {/* Panel Header */}
                    <div className="booking-group-panel-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: 'rgba(229, 169, 60, 0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--gold)'
                          }}
                        >
                          <Icon name="users" style={{ width: 20, height: 20 }} />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>
                              Đặt vé nhóm — Tự động xếp ghế liền kề
                            </h3>
                          </div>
                          <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--muted)' }}>
                            Đảm bảo dãy ghế liên tục không bị ngăn cách bởi lối đi.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsGroupPanelOpen(false)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--muted)',
                          cursor: 'pointer',
                          padding: 6,
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Đóng bảng đặt vé nhóm"
                      >
                        <Icon name="x" style={{ width: 18, height: 18 }} />
                      </button>
                    </div>

                    {/* Controls Row */}
                    <div className="booking-group-controls">
                      {/* Group Size selector */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
                          Số lượng người / vé (2 – 8 ghế):
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {[2, 3, 4, 5, 6, 7, 8].map((size) => {
                            const isCurrent = groupSize === size
                            return (
                              <button
                                key={size}
                                type="button"
                                onClick={() => setGroupSize(size)}
                                style={{
                                  width: 38,
                                  height: 38,
                                  borderRadius: 10,
                                  border: isCurrent ? '1.5px solid var(--gold)' : '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                                  background: isCurrent ? 'var(--gold)' : 'color-mix(in srgb, var(--text) 4%, transparent)',
                                  color: isCurrent ? '#000' : 'var(--text)',
                                  fontWeight: 800,
                                  fontSize: 14,
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                {size}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Seat Type Preference */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
                          Ưu tiên loại ghế:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {[
                            { id: 'ANY', label: 'Tất cả (Đẹp nhất)' },
                            { id: 'VIP', label: 'VIP' },
                            { id: 'STANDARD', label: 'Thường' }
                          ].map((pref) => {
                            const isCurrent = preferredSeatType === pref.id
                            return (
                              <button
                                key={pref.id}
                                type="button"
                                onClick={() => setPreferredSeatType(pref.id)}
                                style={{
                                  padding: '0 12px',
                                  height: 38,
                                  borderRadius: 10,
                                  border: isCurrent ? '1.5px solid var(--gold)' : '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                                  background: isCurrent ? 'rgba(229, 169, 60, 0.18)' : 'color-mix(in srgb, var(--text) 4%, transparent)',
                                  color: isCurrent ? 'var(--gold)' : 'var(--muted)',
                                  fontWeight: 700,
                                  fontSize: 12,
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease'
                                }}
                              >
                                {pref.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Action CTA Button */}
                      <div className="booking-group-cta">
                        <button
                          type="button"
                          onClick={handleAutoAllocate}
                          disabled={isAllocating}
                          style={{
                            padding: '0 20px',
                            height: 40,
                            borderRadius: 10,
                            border: 'none',
                            background: 'var(--gold)',
                            color: '#000',
                            fontWeight: 800,
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            width: '100%',
                            cursor: isAllocating ? 'not-allowed' : 'pointer',
                            boxShadow: '0 4px 16px rgba(229, 169, 60, 0.4)',
                            opacity: isAllocating ? 0.7 : 1
                          }}
                        >
                          <Icon name="search" style={{ width: 16, height: 16 }} />
                          <span>{isAllocating ? 'Đang tìm...' : `Tìm & Giữ ${groupSize} ghế đẹp nhất`}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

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
              <div className="seat-map-scroll">
                <div className="seat-map-card">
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
                          const isHeld = seat.status === 'HELD' && !isSelected
                          const isLocking = lockingSeatId === seat.id
                          const isVip = seat.seatType === 'VIP'
                          const isSweetbox = seat.seatType === 'SWEETBOX'

                          // Dynamic styling based on status and type
                          let bgColor = 'color-mix(in srgb, var(--text) 5%, transparent)'
                          let borderColor = 'color-mix(in srgb, var(--text) 16%, transparent)'
                          let textColor = 'var(--text)'
                          let cursor = 'pointer'
                          let boxShadow = 'none'

                          if (isBooked) {
                            bgColor = 'color-mix(in srgb, var(--text) 2%, transparent)'
                            borderColor = 'color-mix(in srgb, var(--text) 4%, transparent)'
                            textColor = 'var(--ink-faint)'
                            cursor = 'not-allowed'
                          } else if (isHeld) {
                            bgColor = 'rgba(245, 158, 11, 0.12)'
                            borderColor = 'rgba(245, 158, 11, 0.55)'
                            textColor = 'var(--ink-amber)'
                            cursor = 'not-allowed'
                          } else if (isSelected) {
                            bgColor = 'var(--gold)'
                            borderColor = 'var(--gold)'
                            textColor = '#000'
                            boxShadow = '0 0 16px rgba(229, 169, 60, 0.65)'
                          } else if (isSweetbox) {
                            bgColor = 'rgba(236, 72, 153, 0.12)'
                            borderColor = 'rgba(236, 72, 153, 0.45)'
                            textColor = 'var(--ink-pink)'
                          } else if (isVip) {
                            bgColor = 'rgba(229, 169, 60, 0.12)'
                            borderColor = 'rgba(229, 169, 60, 0.45)'
                            textColor = 'var(--gold)'
                          }

                          let titleText = `${seat.seatCode} • ${seat.seatType} • ${vnd(seat.price)}`
                          if (isBooked) titleText = `${seat.seatCode} • Đã bán`
                          if (isHeld) titleText = `${seat.seatCode} • Đang có người giữ chỗ`

                          return (
                            <button
                              key={seat.id}
                              type="button"
                              onClick={() => handleToggleSeat(seat)}
                              disabled={isBooked || isHeld || isLocking || isAllocating}
                              title={titleText}
                              aria-label={`Ghế ${seat.seatCode}, loại ${seat.seatType}, giá ${seat.price} đồng`}
                              style={{
                                width: isSweetbox ? 60 : 38,
                                height: 36,
                                borderRadius: isSweetbox ? '10px 10px 6px 6px' : '8px 8px 5px 5px',
                                border: `1.5px ${isHeld ? 'dashed' : 'solid'} ${borderColor}`,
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
                                padding: 0,
                                opacity: isLocking ? 0.6 : 1
                              }}
                            >
                              {isBooked ? '✕' : isHeld ? '🔒' : seat.seatCode}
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
              </div>
              <p className="seat-map-scroll-hint">Vuốt ngang để xem toàn bộ sơ đồ ghế</p>

              {/* Seat Legend */}
              <div className="seat-legend-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'color-mix(in srgb, var(--text) 5%, transparent)', border: '1px solid color-mix(in srgb, var(--text) 16%, transparent)' }} />
                  <span>Ghế thường</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(229, 169, 60, 0.15)', border: '1px solid var(--gold)' }} />
                  <span style={{ color: 'var(--gold)' }}>Ghế VIP</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 28, height: 18, borderRadius: 4, background: 'rgba(236, 72, 153, 0.15)', border: '1px solid var(--ink-pink)' }} />
                  <span style={{ color: 'var(--ink-pink)' }}>Ghế đôi (Sweetbox)</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'var(--gold)', border: '1px solid var(--gold)' }} />
                  <span style={{ color: 'var(--text)', fontWeight: 600 }}>Đang chọn</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(245, 158, 11, 0.15)', border: '1.5px dashed rgba(245, 158, 11, 0.6)', color: 'var(--ink-amber)', fontSize: 10, display: 'grid', placeItems: 'center' }}>
                    🔒
                  </div>
                  <span style={{ color: 'var(--ink-amber)' }}>Đang giữ chỗ</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'color-mix(in srgb, var(--text) 2%, transparent)', border: '1px solid color-mix(in srgb, var(--text) 6%, transparent)', color: 'var(--ink-faint)', fontSize: 10, display: 'grid', placeItems: 'center' }}>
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
      <footer className="booking-footer">
        <div className="wrap booking-footer-wrap">
          {/* Selected seats info */}
          <div className="booking-footer-seats">
            {seatMap?.moviePoster && (
              <img
                src={seatMap.moviePoster}
                alt=""
                className="booking-footer-poster"
              />
            )}
            <div className="booking-footer-seats-meta">
              <div className="booking-footer-label">
                Ghế đã chọn ({selectedSeats.length}/{MAX_SEATS})
              </div>
              <div
                className="booking-footer-seat-list"
                style={{ color: selectedSeats.length > 0 ? 'var(--gold)' : 'var(--muted)' }}
              >
                {selectedSeats.length > 0
                  ? selectedSeats.map((s) => s.seatCode).join(', ')
                  : 'Vui lòng chọn ghế trên sơ đồ'}
              </div>
            </div>
          </div>

          {/* Price & Timer */}
          <div className="booking-footer-meta">
            {selectedSeats.length > 0 && (
              <div className="booking-footer-timer">
                <div style={{ fontSize: 11, color: isWarningTime ? 'var(--ink-red)' : 'var(--muted)' }}>
                  Thời gian giữ ghế:
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: isWarningTime ? 'var(--ink-red)' : 'var(--gold)' }}>
                  {timerLabel}
                </div>
              </div>
            )}

            <div className="booking-footer-price">
              <div className="booking-footer-label">Tổng tạm tính vé</div>
              <div className="booking-footer-total">{vnd(totalSeatAmount)}</div>
            </div>
          </div>

          {/* Action CTA */}
          <button
            type="button"
            className="btn btn-gold booking-footer-cta"
            onClick={handleProceedToFnb}
            disabled={!canProceed}
            style={{
              boxShadow: selectedSeats.length > 0 ? '0 4px 20px rgba(229, 169, 60, 0.35)' : 'none'
            }}
          >
            <span>Tiếp tục: Chọn bắp nước</span>
            <Icon name="arrow-right" />
          </button>
        </div>
      </footer>

      {/* Timeout Modal */}
      {isTimeoutModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: 20,
              padding: 32,
              maxWidth: 420,
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)'
            }}
          >
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
              <Icon name="clock" style={{ width: 28, height: 28 }} />
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>Hết thời gian giữ chỗ!</h3>
            <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6, marginBottom: 24 }}>
              Thời gian giữ ghế 5 phút của bạn đã kết thúc. Các ghế bạn chọn đã được mở lại cho khách hàng khác trên hệ thống.
            </p>
            <button
              type="button"
              className="btn btn-gold"
              onClick={handleResetAfterTimeout}
              style={{ width: '100%', height: 46, fontSize: 15, fontWeight: 700, borderRadius: 12 }}
            >
              Chọn lại ghế
            </button>
          </div>
        </div>
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
