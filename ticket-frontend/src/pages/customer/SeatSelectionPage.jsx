import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ticketingService } from '../../services/ticketingService'
import { CINEMAS, vnd, fmtDate } from '../../services/mockData'
import { getClientToken } from '../../utils/sessionToken'

export function SeatSelectionPage() {
  const { showtimeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const clientToken = useMemo(() => getClientToken(), [])

  const [seatMap, setSeatMap] = useState(location.state?.seatMap || null)
  const [selectedSeats, setSelectedSeats] = useState(location.state?.selectedSeats || [])
  const [lockExpiresAt, setLockExpiresAt] = useState(location.state?.lockExpiresAt || null)
  const [remainingSeconds, setRemainingSeconds] = useState(300)
  const [isTimeoutModalOpen, setIsTimeoutModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(!location.state?.seatMap)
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

  // Initial load and background polling every 10 seconds
  useEffect(() => {
    if (!showtimeId) {
      navigate('/')
      return
    }

    let isMounted = true
    ticketingService
      .getShowtimeSeatMap(showtimeId, clientToken)
      .then((data) => {
        if (!isMounted) return
        setSeatMap(data)
        setIsLoading(false)
        if (data?.seats) {
          const serverHeldByMe = data.seats.filter((s) => s.status === 'SELECTED')
          if (serverHeldByMe.length > 0) {
            setSelectedSeats(serverHeldByMe)
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load seat map:', err)
        if (isMounted) setIsLoading(false)
      })

    const interval = setInterval(() => {
      ticketingService
        .getShowtimeSeatMap(showtimeId, clientToken)
        .then((data) => {
          if (isMounted) setSeatMap(data)
        })
        .catch(() => { })
    }, 10000)

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [showtimeId, clientToken, navigate])

  // Countdown timer logic based on lockExpiresAt
  useEffect(() => {
    if (!lockExpiresAt || selectedSeats.length === 0) {
      return
    }

    const updateTimer = () => {
      const now = Date.now()
      const diffSeconds = Math.max(0, Math.floor((lockExpiresAt - now) / 1000))
      setRemainingSeconds(diffSeconds)

      if (diffSeconds <= 0) {
        setIsTimeoutModalOpen(true)
      }
    }

    updateTimer()
    const timerInterval = setInterval(updateTimer, 1000)

    return () => clearInterval(timerInterval)
  }, [lockExpiresAt, selectedSeats.length])

  // Toggle seat selection with Redis Lock API
  const handleToggleSeat = async (seat) => {
    if (seat.status === 'BOOKED' || seat.status === 'BLOCKED') return
    if (seat.status === 'HELD') {
      showToast(`Ghế ${seat.seatCode} đang có khách hàng khác giữ chỗ. Vui lòng chọn ghế khác.`)
      return
    }

    const isAlreadySelected = selectedSeats.some((s) => s.id === seat.id)

    if (isAlreadySelected) {
      // Bỏ chọn ghế -> Gọi Unlock API
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id))
      try {
        await ticketingService.unlockSeats(showtimeId, [seat.id], clientToken)
        if (selectedSeats.length === 1) {
          setLockExpiresAt(null)
        }
      } catch (err) {
        console.warn('Unlock API warning:', err.message)
      }
    } else {
      // Chọn ghế mới -> Gọi Lock API
      if (selectedSeats.length >= MAX_SEATS) {
        showToast(`Bạn chỉ có thể chọn tối đa ${MAX_SEATS} ghế trong một lần đặt.`)
        return
      }

      setLockingSeatId(seat.id)
      try {
        const lockRes = await ticketingService.lockSeats(showtimeId, [seat.id], clientToken)
        setSelectedSeats((prev) => [...prev, seat])

        const expireTime = lockRes.expiresAt ? new Date(lockRes.expiresAt).getTime() : null
        if (expireTime) {
          setLockExpiresAt(expireTime)
        }
        setRemainingSeconds(lockRes.remainingSeconds || 300)
      } catch (err) {
        const errorMsg =
          err.response?.data?.message || `Ghế ${seat.seatCode} đang được người khác giữ chỗ. Vui lòng chọn ghế khác.`
        showToast(errorMsg)
        // Cập nhật trạng thái ghế trên giao diện thành HELD
        setSeatMap((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            seats: prev.seats.map((s) => (s.id === seat.id ? { ...s, status: 'HELD' } : s))
          }
        })
      } finally {
        setLockingSeatId(null)
      }
    }
  }

  // Handle timeout modal confirmation
  const handleResetAfterTimeout = async () => {
    setIsTimeoutModalOpen(false)
    setSelectedSeats([])
    setLockExpiresAt(null)
    setRemainingSeconds(300)
    try {
      const data = await ticketingService.getShowtimeSeatMap(showtimeId, clientToken)
      setSeatMap(data)
    } catch (e) {
      console.warn(e)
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
    navigate('/')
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
    if (isAllocating) return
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
          ticketingService.unlockSeats(showtimeId, seatsToRelease, clientToken).catch(() => {})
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
        err.message ||
        `Không thể tìm thấy ${groupSize} ghế liền kề phù hợp. Vui lòng thử chọn số lượng khác hoặc đổi loại ghế.`
      showToast(errorMsg)
    } finally {
      setIsAllocating(false)
    }
  }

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
        totalSeatAmount,
        clientToken,
        lockExpiresAt
      }
    })
  }

  const isWarningTime = remainingSeconds <= 60 && selectedSeats.length > 0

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
              onClick={handleBack}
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

          {/* Stepper Navigation & Countdown Timer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {selectedSeats.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: 20,
                  background: isWarningTime ? 'rgba(239, 68, 68, 0.18)' : 'rgba(229, 169, 60, 0.12)',
                  border: `1.5px solid ${isWarningTime ? '#ef4444' : 'var(--gold)'}`,
                  color: isWarningTime ? '#f87171' : 'var(--gold)',
                  fontWeight: 800,
                  fontSize: 14,
                  animation: isWarningTime ? 'pulse 1s infinite' : 'none'
                }}
              >
                <Icon name="clock" style={{ width: 16, height: 16 }} />
                <span>Giữ chỗ: {formatTimer(remainingSeconds)}</span>
              </div>
            )}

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
        </div>
      </header>

      {/* Main Seat Map Area */}
      <main style={{ flex: 1, padding: '36px 0 140px', overflowX: 'hidden' }}>
        <div className="wrap" style={{ maxWidth: 960, margin: '0 auto', textAlign: 'center' }}>
          {isLoading ? (
            <div style={{ padding: '80px 0', color: 'var(--muted)', fontSize: 15 }}>
              <Icon name="clock" style={{ width: 28, height: 28, marginBottom: 12, animation: 'spin 2s linear infinite' }} />
              <div>Đang tải sơ đồ phòng chiếu & ma trận ghế thời gian thực từ Redis...</div>
            </div>
          ) : (
            <>
              {/* Group Booking Toolbar & Allocation Panel (UC08) */}
              <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'center' }}>
                {!isGroupPanelOpen ? (
                  <button
                    type="button"
                    onClick={() => setIsGroupPanelOpen(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 22px',
                      borderRadius: 30,
                      background: 'rgba(229, 169, 60, 0.08)',
                      border: '1.5px solid rgba(229, 169, 60, 0.4)',
                      color: 'var(--gold)',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                      boxShadow: '0 4px 18px rgba(0, 0, 0, 0.25)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(229, 169, 60, 0.16)'
                      e.currentTarget.style.borderColor = 'var(--gold)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(229, 169, 60, 0.08)'
                      e.currentTarget.style.borderColor = 'rgba(229, 169, 60, 0.4)'
                    }}
                  >
                    <Icon name="users" style={{ width: 18, height: 18 }} />
                    <span>Đặt vé nhóm (2–8 người): Tự động tìm ghế liền kề</span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        padding: '2px 8px',
                        borderRadius: 12,
                        background: 'var(--gold)',
                        color: '#000',
                        letterSpacing: '0.05em'
                      }}
                    >
                      AI Tối ưu
                    </span>
                  </button>
                ) : (
                  <div
                    style={{
                      maxWidth: 720,
                      width: '100%',
                      background: 'linear-gradient(180deg, rgba(26, 32, 48, 0.95) 0%, rgba(15, 18, 26, 0.98) 100%)',
                      border: '1.5px solid rgba(229, 169, 60, 0.45)',
                      borderRadius: 18,
                      padding: '20px 24px',
                      boxShadow: '0 12px 36px rgba(0, 0, 0, 0.5), 0 0 20px rgba(229, 169, 60, 0.12)',
                      textAlign: 'left',
                      position: 'relative'
                    }}
                  >
                    {/* Panel Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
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
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#f8fafc' }}>
                              Đặt vé nhóm — Tự động xếp ghế liền kề
                            </h3>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: 10,
                                background: 'rgba(229, 169, 60, 0.2)',
                                color: 'var(--gold)',
                                border: '1px solid rgba(229, 169, 60, 0.35)'
                              }}
                            >
                              UC08
                            </span>
                          </div>
                          <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--muted)' }}>
                            Thuật toán quét ma trận ghế từ tâm màn hình ra ngoài, đảm bảo dãy ghế liên tục không bị ngăn cách bởi lối đi.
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
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', justifyContent: 'space-between' }}>
                      {/* Group Size selector */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>
                          Số lượng người / vé (2 – 8 ghế):
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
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
                                  border: isCurrent ? '1.5px solid var(--gold)' : '1px solid rgba(255, 255, 255, 0.12)',
                                  background: isCurrent ? 'var(--gold)' : 'rgba(255, 255, 255, 0.04)',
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
                        <div style={{ display: 'flex', gap: 6 }}>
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
                                  border: isCurrent ? '1.5px solid var(--gold)' : '1px solid rgba(255, 255, 255, 0.12)',
                                  background: isCurrent ? 'rgba(229, 169, 60, 0.18)' : 'rgba(255, 255, 255, 0.04)',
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
                      <div>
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
                            gap: 8,
                            cursor: isAllocating ? 'not-allowed' : 'pointer',
                            boxShadow: '0 4px 16px rgba(229, 169, 60, 0.4)',
                            opacity: isAllocating ? 0.7 : 1
                          }}
                        >
                          <Icon name="sparkles" style={{ width: 16, height: 16 }} />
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
                          const isHeld = seat.status === 'HELD' && !isSelected
                          const isLocking = lockingSeatId === seat.id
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
                          } else if (isHeld) {
                            bgColor = 'rgba(245, 158, 11, 0.12)'
                            borderColor = 'rgba(245, 158, 11, 0.55)'
                            textColor = '#f59e0b'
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

                          let titleText = `${seat.seatCode} • ${seat.seatType} • ${vnd(seat.price)}`
                          if (isBooked) titleText = `${seat.seatCode} • Đã bán`
                          if (isHeld) titleText = `${seat.seatCode} • Đang có người giữ chỗ (Redis Lock)`

                          return (
                            <button
                              key={seat.id}
                              type="button"
                              onClick={() => handleToggleSeat(seat)}
                              disabled={isBooked || isHeld || isLocking}
                              title={titleText}
                              aria-label={`Ghế ${seat.seatCode}, loại ${seat.seatType}, giá ${seat.price} đồng`}
                              style={{
                                width: isSweetbox ? 60 : 38,
                                height: 36,
                                borderRadius: isSweetbox ? '10px 10px 6px 6px' : '8px 8px 5px 5px',
                                border: `1.5px solid ${borderColor}`,
                                borderStyle: isHeld ? 'dashed' : 'solid',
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
                  <span>Ghế thường</span>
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
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(245, 158, 11, 0.15)', border: '1.5px dashed rgba(245, 158, 11, 0.6)', color: '#f59e0b', fontSize: 10, display: 'grid', placeItems: 'center' }}>
                    🔒
                  </div>
                  <span style={{ color: '#f59e0b' }}>Đang giữ chỗ</span>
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

          {/* Price & Action button & Timer */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {selectedSeats.length > 0 && (
              <div style={{ textAlign: 'right', marginRight: 8 }}>
                <div style={{ fontSize: 11, color: isWarningTime ? '#f87171' : 'var(--muted)' }}>Thời gian giữ ghế:</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: isWarningTime ? '#f87171' : 'var(--gold)' }}>
                  {formatTimer(remainingSeconds)}
                </div>
              </div>
            )}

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
              background: '#161f30',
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
