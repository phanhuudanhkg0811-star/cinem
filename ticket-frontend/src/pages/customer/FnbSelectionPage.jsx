import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { fnbService } from '../../services/fnbService'
import { ticketingService } from '../../services/ticketingService'
import { paymentService } from '../../services/paymentService'
import { CINEMAS, vnd, fmtDate, FNB as FALLBACK_FNB } from '../../services/mockData'
import { useAuth } from '../../hooks/useAuth'
import { getClientToken } from '../../utils/sessionToken'

export function FnbSelectionPage() {
  const { showtimeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const currentCinema = CINEMAS[0]

  // Data from previous step (Seat Selection)
  const initialSeatMap = location.state?.seatMap || null
  const selectedSeats = useMemo(() => location.state?.selectedSeats || [], [location.state?.selectedSeats])
  const initialSeatTotal = location.state?.totalSeatAmount || selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0)
  const clientToken = useMemo(() => location.state?.clientToken || getClientToken(), [location.state?.clientToken])
  const lockExpiresAt = location.state?.lockExpiresAt || null

  const [seatMap, setSeatMap] = useState(initialSeatMap)
  const [seatMapError, setSeatMapError] = useState(false)
  const [seatMapRetry, setSeatMapRetry] = useState(0)
  const [fnbItems, setFnbItems] = useState([])
  const [cart, setCart] = useState({}) // { [itemId]: qty }
  const [selectedCategory, setSelectedCategory] = useState('ALL') // 'ALL' | 'COMBO' | 'POPCORN' | 'DRINK'
  const [remainingSeconds, setRemainingSeconds] = useState(300)
  const [isTimeoutModalOpen, setIsTimeoutModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [toastMessage, setToastMessage] = useState('')

  // Checkout modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isSuccessOpen, setIsSuccessOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState('VNPAY') // 'VNPAY' | 'MOCK_FALLBACK' | 'MOMO' | 'VIETQR'
  const [bookingResult, setBookingResult] = useState(null)
  const checkoutIdempotencyRef = useRef({ fingerprint: '', key: '' })

  // Coupon / Voucher states
  const [couponCodeInput, setCouponCodeInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)
  const [couponError, setCouponError] = useState('')
  const [availableCoupons, setAvailableCoupons] = useState([])
  const [couponTab, setCouponTab] = useState('INPUT') // 'INPUT' | 'LIST'

  // Guest customer form
  const [guestForm, setGuestForm] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    email: user?.email || ''
  })
  const [formErrors, setFormErrors] = useState({})

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3000)
  }

  // Load showtime info if missing
  useEffect(() => {
    if (!showtimeId) {
      navigate('/')
      return
    }

    if (seatMap) return

    let active = true
    ticketingService
      .getShowtimeSeatMap(showtimeId)
      .then((data) => {
        if (active) {
          setSeatMap(data)
          setSeatMapError(false)
        }
      })
      .catch(() => {
        if (active) setSeatMapError(true)
      })
    return () => { active = false }
  }, [showtimeId, seatMap, navigate, seatMapRetry])

  // Load available active coupons for logged-in members
  useEffect(() => {
    if (!user) return
    let active = true
    fnbService
      .getCoupons()
      .then((data) => {
        if (active && data && Array.isArray(data)) {
          setAvailableCoupons(data)
        }
      })
      .catch((err) => console.warn('Could not load coupons:', err))
    return () => {
      active = false
    }
  }, [user])

  // Countdown timer based on Redis lock expiration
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

  // Load F&B menu catalog
  useEffect(() => {
    let isMounted = true

    fnbService
      .getItems()
      .then((data) => {
        if (!isMounted) return
        if (data && data.length > 0) {
          setFnbItems(
            data.map((item) => ({
              id: item.id,
              name: item.itemName,
              type: item.itemType || 'COMBO',
              price: item.unitPrice,
              stock: item.stockQuantity,
              img: item.imageUrl || 'https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&q=80',
              description:
                item.itemType === 'COMBO'
                  ? 'Bao gồm bắp rang bơ thơm ngon và nước ngọt tươi mát'
                  : item.itemType === 'POPCORN'
                    ? 'Bắp rang bơ nóng giòn được chế biến trực tiếp tại rạp'
                    : 'Nước giải khát có ga ướp lạnh phục vụ cùng đá'
            }))
          )
        } else {
          setFnbItems(
            FALLBACK_FNB.map((item) => ({
              ...item,
              type: item.name.includes('Combo') ? 'COMBO' : item.name.includes('Coca') ? 'DRINK' : 'POPCORN',
              description: item.name.includes('Combo')
                ? 'Combo siêu tiết kiệm cho trải nghiệm điện ảnh hoàn hảo'
                : 'Món ăn vặt thơm ngon chuẩn vị Cinem'
            }))
          )
        }
      })
      .catch(() => {
        if (isMounted) {
          setFnbItems(
            FALLBACK_FNB.map((item) => ({
              ...item,
              type: item.name.includes('Combo') ? 'COMBO' : item.name.includes('Coca') ? 'DRINK' : 'POPCORN',
              description: item.name.includes('Combo')
                ? 'Combo siêu tiết kiệm cho trải nghiệm điện ảnh hoàn hảo'
                : 'Món ăn vặt thơm ngon chuẩn vị Cinem'
            }))
          )
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // Cart operations
  const handleInc = (id) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }))
  }

  const handleDec = (id) => {
    setCart((prev) => {
      const next = { ...prev }
      if (next[id] > 1) {
        next[id] -= 1
      } else {
        delete next[id]
      }
      return next
    })
  }

  const handleRemoveItem = (id) => {
    setCart((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const handleClearFnb = () => {
    setCart({})
  }

  // Filter items by category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'ALL') return fnbItems
    return fnbItems.filter((i) => i.type === selectedCategory)
  }, [fnbItems, selectedCategory])

  // Calculation of totals
  const totalSeatAmount = initialSeatTotal

  const totalFnbCount = Object.values(cart).reduce((a, b) => a + b, 0)

  const itemsMap = useMemo(() => {
    return fnbItems.reduce((acc, item) => {
      acc[item.id] = item
      return acc
    }, {})
  }, [fnbItems])

  const totalFnbAmount = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = itemsMap[id]
    return sum + (item ? item.price * qty : 0)
  }, 0)

  const subtotal = totalSeatAmount + totalFnbAmount
  const discountAmount = user && appliedCoupon ? appliedCoupon.discountAmount : 0
  const grandTotal = Math.max(0, subtotal - discountAmount)

  // Navigation back to seat selection
  const handleBackToSeats = () => {
    navigate(`/booking/${showtimeId}`, {
      state: {
        showtimeId,
        seatMap,
        selectedSeats,
        clientToken,
        lockExpiresAt
      }
    })
  }

  // Proceed actions
  const handleSkipFnb = () => {
    setCart({})
    setIsCheckoutOpen(true)
  }

  const handleProceedToCheckout = () => {
    setIsCheckoutOpen(true)
  }

  // Apply coupon / voucher code
  const handleApplyCoupon = async (e) => {
    if (e) e.preventDefault()
    if (!user) {
      setCouponError('Vui lòng đăng nhập tài khoản thành viên để sử dụng mã ưu đãi.')
      return
    }
    const cleanCode = couponCodeInput.trim().toUpperCase()
    if (!cleanCode) {
      setCouponError('Vui lòng nhập mã giảm giá')
      return
    }

    setIsApplyingCoupon(true)
    setCouponError('')

    try {
      const res = await fnbService.validateCoupon(cleanCode, subtotal)
      setAppliedCoupon(res)
      showToast(`Áp dụng mã ${res.code} thành công: -${vnd(res.discountAmount)}`)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.'
      setCouponError(msg)
      setAppliedCoupon(null)
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  // Apply directly from voucher list tab
  const handleApplyDirectly = async (code) => {
    if (!user) {
      setCouponError('Vui lòng đăng nhập tài khoản thành viên để sử dụng mã ưu đãi.')
      return
    }
    setCouponCodeInput(code)
    setIsApplyingCoupon(true)
    setCouponError('')

    try {
      const res = await fnbService.validateCoupon(code, subtotal)
      setAppliedCoupon(res)
      showToast(`Áp dụng mã ${res.code} thành công: -${vnd(res.discountAmount)}`)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.'
      setCouponError(msg)
      setAppliedCoupon(null)
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  // Remove applied coupon
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCodeInput('')
    setCouponError('')
    showToast('Đã hủy áp dụng mã giảm giá')
  }

  // Confirm booking & payment
  const handleConfirmPayment = async (e) => {
    e.preventDefault()

    if (!user) {
      const errors = {}
      if (!guestForm.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên của bạn'
      if (!guestForm.phoneNumber.trim()) errors.phoneNumber = 'Vui lòng nhập số điện thoại'
      if (!guestForm.email.trim()) errors.email = 'Vui lòng nhập email để nhận vé'
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors)
        return
      }
    }

    setIsSubmitting(true)

    const fnbPayload = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({
        fnbItemId: Number(id),
        quantity: qty
      }))

    const bookingPayload = {
      showtimeId: Number(showtimeId),
      seatIds: selectedSeats.map((s) => s.id),
      clientToken,
      paymentMethod: selectedPayment,
      guestName: !user ? guestForm.fullName.trim() : null,
      guestPhone: !user ? guestForm.phoneNumber.trim() : null,
      guestEmail: !user ? guestForm.email.trim() : null,
      fnbItems: fnbPayload,
      couponCode: user && appliedCoupon ? appliedCoupon.code : null
    }

    try {
      // Reuse the same Idempotency-Key for identical checkout payload to prevent duplicate orders on double-click/retry
      const payloadFingerprint = JSON.stringify(bookingPayload)
      if (checkoutIdempotencyRef.current.fingerprint !== payloadFingerprint || !checkoutIdempotencyRef.current.key) {
        const nextKey =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        checkoutIdempotencyRef.current = { fingerprint: payloadFingerprint, key: nextKey }
      }

      // All online payments (VNPAY, MOCK_FALLBACK, VIETQR, MOMO) flow through payment gateway
      const payRes = await paymentService.createPaymentUrl(bookingPayload, checkoutIdempotencyRef.current.key)
      if (payRes && payRes.paymentUrl) {
        if (payRes.paymentUrl.startsWith('http')) {
          window.location.href = payRes.paymentUrl
          return
        } else {
          navigate(payRes.paymentUrl)
          return
        }
      }

      const result = await ticketingService.createBooking(bookingPayload)
      setBookingResult(result)
      setIsCheckoutOpen(false)
      setIsSuccessOpen(true)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Không thể tạo đơn đặt vé. Vui lòng thử lại.'
      showToast(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar Header */}
      <header className="booking-header">
        <div className="booking-header-wrap">
          <div className="booking-header-left">
            <button
              type="button"
              className="booking-back-btn"
              onClick={handleBackToSeats}
              title="Quay lại chọn ghế"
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
            {lockExpiresAt && selectedSeats.length > 0 && (
              <div className={`booking-timer-pill ${remainingSeconds <= 60 ? 'warning' : 'normal'}`}>
                <Icon name="clock" style={{ width: 15, height: 15 }} />
                <span>
                  <span className="booking-timer-label">Giữ chỗ: </span>
                  <strong>
                    {Math.floor(remainingSeconds / 60).toString().padStart(2, '0')}:
                    {(remainingSeconds % 60).toString().padStart(2, '0')}
                  </strong>
                </span>
              </div>
            )}

            <div className="booking-stepper">
              <button
                type="button"
                onClick={handleBackToSeats}
                className="booking-step-item"
                style={{
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  background: 'none',
                  border: 'none',
                  padding: 0
                }}
              >
                <span className="booking-step-num" style={{ background: 'rgba(16, 185, 129, 0.2)', color: 'var(--ink-green)' }}>
                  ✓
                </span>
                <span>Ghế ({selectedSeats.length})</span>
              </button>
              <span className="booking-step-arrow">&rarr;</span>
              <span className="booking-step-item" style={{ color: 'var(--gold)', fontWeight: 700 }}>
                <span className="booking-step-num" style={{ background: 'var(--gold)', color: '#000' }}>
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

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: '32px 0 100px' }}>
        <div className="wrap" style={{ maxWidth: 1200, margin: '0 auto' }}>
          {/* Check if user navigated without selecting seats */}
          {seatMapError && (
            <div className="state-box" role="alert">
              <strong>Không tải được thông tin suất chiếu</strong>
              <p>Kiểm tra kết nối rồi thử lại.</p>
              <button className="btn btn-ghost" type="button" onClick={() => setSeatMapRetry((value) => value + 1)}>
                Thử lại
              </button>
            </div>
          )}
          {selectedSeats.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 24px',
                background: 'color-mix(in srgb, var(--text) 2%, transparent)',
                borderRadius: 20,
                border: '1px solid var(--line)',
                maxWidth: 540,
                margin: '40px auto'
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: 'rgba(229, 169, 60, 0.1)',
                  color: 'var(--gold)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 20
                }}
              >
                <Icon name="ticket" style={{ width: 32, height: 32 }} />
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>Bạn chưa chọn ghế xem phim</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
                Vui lòng quay lại bước trước để chọn ghế ngồi phù hợp trước khi đặt thêm bắp nước.
              </p>
              <button
                type="button"
                className="btn btn-gold"
                onClick={handleBackToSeats}
                style={{ gap: 8, padding: '0 24px' }}
              >
                <Icon name="chevron-left" />
                <span>Quay lại sơ đồ chọn ghế</span>
              </button>
            </div>
          ) : (
            <div className="booking-fnb-layout">
              {/* Left Column: F&B Menu Catalog */}
              <div style={{ minWidth: 0 }}>
                {/* Informational Guidance Banner */}
                <div className="booking-fnb-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'rgba(229, 169, 60, 0.15)',
                        color: 'var(--gold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <Icon name="popcorn" style={{ width: 22, height: 22 }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--gold)' }}>
                        Combo Bắp Nước Ưu Đãi (Không bắt buộc)
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
                        Tiết kiệm đến 20% khi đặt trước online. Nhận nhanh tại quầy Concession Bar không cần xếp hàng.
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleSkipFnb}
                    style={{
                      borderColor: 'color-mix(in srgb, var(--text) 15%, transparent)',
                      color: 'var(--text)',
                      flexShrink: 0
                    }}
                  >
                    <span>Bỏ qua bắp nước &rarr;</span>
                  </button>
                </div>

                {/* Category Filter Tabs */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
                  {[
                    { key: 'ALL', label: 'Tất cả' },
                    { key: 'COMBO', label: '🍿 Combo tiết kiệm' },
                    { key: 'POPCORN', label: 'Bắp rang bơ' },
                    { key: 'DRINK', label: 'Nước ngọt & Khác' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSelectedCategory(tab.key)}
                      style={{
                        padding: '8px 18px',
                        borderRadius: 999,
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        background: selectedCategory === tab.key ? 'var(--gold)' : 'color-mix(in srgb, var(--text) 5%, transparent)',
                        color: selectedCategory === tab.key ? '#000' : 'var(--muted)',
                        border: selectedCategory === tab.key ? '1px solid var(--gold)' : '1px solid var(--line)'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* F&B Items Grid */}
                {isLoading ? (
                  <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--muted)' }}>
                    <Icon name="clock" style={{ width: 28, height: 28, animation: 'spin 2s linear infinite', marginBottom: 12 }} />
                    <div>Đang tải thực đơn bắp nước...</div>
                  </div>
                ) : (
                  <div className="booking-fnb-grid">
                    {filteredItems.map((item) => {
                      const qty = cart[item.id] || 0
                      const isSelected = qty > 0

                      return (
                        <div
                          key={item.id}
                          style={{
                            background: isSelected ? 'rgba(229, 169, 60, 0.06)' : 'color-mix(in srgb, var(--text) 2%, transparent)',
                            borderRadius: 16,
                            border: isSelected ? '1.5px solid var(--gold)' : '1px solid var(--line)',
                            padding: 16,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 14,
                            transition: 'all 0.2s ease',
                            boxShadow: isSelected ? '0 8px 24px rgba(229, 169, 60, 0.15)' : 'none'
                          }}
                        >
                          {/* Image & Badge */}
                          <div style={{ position: 'relative', height: 160, borderRadius: 12, overflow: 'hidden' }}>
                            <img
                              src={item.img}
                              alt={item.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            {item.type === 'COMBO' && (
                              <span
                                style={{
                                  position: 'absolute',
                                  top: 10,
                                  left: 10,
                                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                  color: '#000',
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '3px 8px',
                                  borderRadius: 999,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em'
                                }}
                              >
                                Best Seller
                              </span>
                            )}
                          </div>

                          {/* Info */}
                          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>
                              {item.name}
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.4, flex: 1 }}>
                              {item.description}
                            </div>

                            {/* Price & Stepper */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginTop: 14,
                                paddingTop: 12,
                                borderTop: '1px solid color-mix(in srgb, var(--text) 6%, transparent)'
                              }}
                            >
                              <div style={{ fontSize: 17, fontWeight: 900, color: 'var(--gold)', fontFeatureSettings: "'tnum' on" }}>
                                {vnd(item.price)}
                              </div>

                              {/* Stepper Controls */}
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  background: 'color-mix(in srgb, var(--text) 6%, transparent)',
                                  borderRadius: 999,
                                  padding: 3,
                                  border: '1px solid var(--line)'
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleDec(item.id)}
                                  disabled={qty === 0}
                                  aria-label={`Giảm số lượng ${item.name}`}
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: '50%',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: qty > 0 ? 'var(--text)' : 'var(--ink-faint)',
                                    cursor: qty > 0 ? 'pointer' : 'not-allowed',
                                    fontSize: 16,
                                    fontWeight: 700
                                  }}
                                >
                                  −
                                </button>
                                <span
                                  style={{
                                    minWidth: 28,
                                    textAlign: 'center',
                                    fontSize: 14,
                                    fontWeight: 800,
                                    color: isSelected ? 'var(--gold)' : 'var(--muted)'
                                  }}
                                >
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleInc(item.id)}
                                  aria-label={`Tăng số lượng ${item.name}`}
                                  style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: '50%',
                                    background: isSelected ? 'var(--gold)' : 'transparent',
                                    color: isSelected ? '#000' : 'var(--text)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontSize: 16,
                                    fontWeight: 700
                                  }}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Sticky Grand Order Summary */}
              <div
                style={{
                  position: 'sticky',
                  top: 90,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                <div
                  style={{
                    background: 'color-mix(in srgb, var(--text) 2%, transparent)',
                    borderRadius: 20,
                    border: '1px solid var(--line)',
                    padding: 24,
                    boxShadow: '0 20px 48px rgba(0, 0, 0, 0.4)'
                  }}
                >
                  <h2 style={{ fontSize: 17, fontWeight: 800, marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>Tóm tắt đơn hàng</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>Bước 2/3</span>
                  </h2>

                  {/* Movie Info Box */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 12,
                      paddingBottom: 16,
                      borderBottom: '1px solid var(--line)',
                      marginBottom: 16
                    }}
                  >
                    {seatMap?.moviePoster && (
                      <img
                        src={seatMap.moviePoster}
                        alt=""
                        style={{ width: 50, height: 68, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--line)', flexShrink: 0 }}
                      />
                    )}
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)', lineHeight: 1.3 }}>
                        {seatMap?.movieTitle}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 600, marginTop: 4 }}>
                        {currentCinema.name} &bull; {seatMap?.roomName}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                        {seatMap?.startTime
                          ? fmtDate(new Date(seatMap.startTime), { hour: '2-digit', minute: '2-digit', weekday: 'short', day: '2-digit', month: '2-digit' })
                          : 'Hôm nay'}
                      </div>
                    </div>
                  </div>

                  {/* Seat Breakdown */}
                  <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>
                        Vé xem phim ({selectedSeats.length} vé)
                      </span>
                      <button
                        type="button"
                        onClick={handleBackToSeats}
                        style={{ fontSize: 12, color: 'var(--gold)', fontWeight: 600, textDecoration: 'underline' }}
                      >
                        Đổi ghế
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {selectedSeats.map((seat) => (
                        <span
                          key={seat.id}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: 'rgba(229, 169, 60, 0.15)',
                            border: '1px solid var(--gold)',
                            color: 'var(--gold)',
                            fontSize: 11,
                            fontWeight: 700
                          }}
                        >
                          {seat.seatCode} ({seat.seatType})
                        </span>
                      ))}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--muted)' }}>Tiền vé:</span>
                      <strong style={{ fontFeatureSettings: "'tnum' on" }}>{vnd(totalSeatAmount)}</strong>
                    </div>
                  </div>

                  {/* F&B Breakdown */}
                  <div style={{ marginBottom: 18, paddingBottom: 16, borderBottom: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>
                        Bắp nước ({totalFnbCount} phần)
                      </span>
                      {totalFnbCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearFnb}
                          style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}
                        >
                          Xóa tất cả
                        </button>
                      )}
                    </div>

                    {totalFnbCount === 0 ? (
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--muted)',
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: 'color-mix(in srgb, var(--text) 2%, transparent)',
                          border: '1px dashed var(--line)'
                        }}
                      >
                        Chưa chọn bắp nước. Quý khách có thể chọn thêm combo hoặc bấm tiếp tục để thanh toán vé.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {Object.entries(cart).map(([id, qty]) => {
                          const item = itemsMap[id]
                          if (!item) return null

                          return (
                            <div
                              key={id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                fontSize: 13
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(id)}
                                  aria-label={`Xóa ${item.name}`}
                                  style={{ color: 'var(--muted)', cursor: 'pointer', padding: 2 }}
                                >
                                  <Icon name="x" style={{ width: 14, height: 14 }} />
                                </button>
                                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: 180 }}>
                                  {item.name}
                                </span>
                                <span style={{ color: 'var(--gold)', fontWeight: 700 }}>×{qty}</span>
                              </div>
                              <span style={{ fontWeight: 600, fontFeatureSettings: "'tnum' on" }}>
                                {vnd(item.price * qty)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginTop: 10 }}>
                      <span style={{ color: 'var(--muted)' }}>Tiền bắp nước:</span>
                      <strong style={{ fontFeatureSettings: "'tnum' on", color: totalFnbAmount > 0 ? 'var(--gold)' : 'var(--muted)' }}>
                        {vnd(totalFnbAmount)}
                      </strong>
                    </div>
                  </div>

                  {/* Grand Total Calculation */}
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--muted)' }}>TỔNG CỘNG:</span>
                      <span
                        style={{
                          fontSize: 24,
                          fontWeight: 900,
                          color: 'var(--gold)',
                          fontFeatureSettings: "'tnum' on",
                          letterSpacing: '-0.02em'
                        }}
                      >
                        {vnd(grandTotal)}
                      </span>
                    </div>

                    {/* Member Reward Points Highlight */}
                    <div
                      style={{
                        marginTop: 10,
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'rgba(229, 169, 60, 0.08)',
                        border: '1px solid rgba(229, 169, 60, 0.2)',
                        fontSize: 12,
                        color: 'var(--gold)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8
                      }}
                    >
                      <Icon name="crown" style={{ width: 16, height: 16 }} />
                      <span>
                        {user
                          ? `Tích lũy ngay ${vnd(grandTotal * 0.05)} điểm thưởng (5%) cho tài khoản!`
                          : 'Đăng nhập để nhận ngay 5% điểm thưởng tích lũy cho đơn này.'}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-gold"
                      onClick={handleProceedToCheckout}
                      style={{
                        width: '100%',
                        height: 48,
                        justifyContent: 'center',
                        fontSize: 15,
                        fontWeight: 800,
                        boxShadow: '0 4px 20px rgba(229, 169, 60, 0.35)'
                      }}
                    >
                      <span>
                        {totalFnbCount > 0 ? 'Tiếp tục thanh toán' : 'Tiếp tục thanh toán vé'}
                      </span>
                      <Icon name="arrow-right" />
                    </button>

                    {totalFnbCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={handleSkipFnb}
                        style={{
                          width: '100%',
                          height: 42,
                          justifyContent: 'center',
                          fontSize: 13,
                          color: 'var(--muted)',
                          borderColor: 'var(--line)'
                        }}
                      >
                        <span>Bỏ qua bắp nước (Chỉ mua vé {vnd(totalSeatAmount)})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Assurance note */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px', color: 'var(--muted)', fontSize: 12 }}>
                  <Icon name="shield-check" style={{ width: 18, height: 18, color: 'var(--ink-green)' }} />
                  <span>Cam kết bảo mật giao dịch & hoàn tiền nếu có lỗi hệ thống.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div
          className="overlay open"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setIsCheckoutOpen(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(5, 7, 12, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto'
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 'min(520px, 100%)',
              maxHeight: 'min(88vh, 740px)',
              margin: 'auto',
              borderRadius: 20,
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 20px',
                borderBottom: '1px solid var(--line)',
                flexShrink: 0,
                background: 'color-mix(in srgb, var(--text) 2%, transparent)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: 'rgba(229, 169, 60, 0.15)',
                    color: 'var(--gold)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Icon name="credit-card" style={{ width: 17, height: 17 }} />
                </div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                  Xác nhận thanh toán
                </h3>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsCheckoutOpen(false)}
                disabled={isSubmitting}
                aria-label="Đóng"
                style={{ width: 32, height: 32 }}
              >
                <Icon name="x" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleConfirmPayment}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: '1 1 auto',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              {/* Scrollable Form Body */}
              <div
                style={{
                  flex: '1 1 auto',
                  overflowY: 'auto',
                  padding: '16px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                {/* Order Recap Banner */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'color-mix(in srgb, var(--text) 3%, transparent)',
                    border: '1px solid var(--line)'
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)' }}>
                    {seatMap?.movieTitle}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    {currentCinema.name} &bull; {seatMap?.roomName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--gold)', marginTop: 2, fontWeight: 600 }}>
                    Ghế: {selectedSeats.map((s) => s.seatCode).join(', ')} ({selectedSeats.length} vé)
                    {totalFnbCount > 0 && ` + ${totalFnbCount} phần bắp nước`}
                  </div>
                </div>

                {/* Customer Contact Information */}
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, display: 'block', color: 'var(--text)' }}>
                    Thông tin nhận vé điện tử:
                  </label>

                  {user ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: 'linear-gradient(135deg, rgba(229, 169, 60, 0.15), color-mix(in srgb, var(--bg) 40%, transparent))',
                        border: '1px solid var(--gold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 800 }}>{user.fullName || 'Khách hàng'}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                          {user.email} {user.phoneNumber && `• ${user.phoneNumber}`}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          padding: '2px 8px',
                          borderRadius: 99,
                          background: 'var(--gold)',
                          color: '#000',
                          fontWeight: 800
                        }}
                      >
                        MEMBER
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div>
                        <input
                          type="text"
                          placeholder="Họ và tên của bạn *"
                          value={guestForm.fullName}
                          onChange={(e) => setGuestForm({ ...guestForm, fullName: e.target.value })}
                          style={{
                            width: '100%',
                            height: 42,
                            padding: '0 14px',
                            borderRadius: 8,
                            background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                            border: formErrors.fullName ? '1px solid #ef4444' : '1px solid var(--line)',
                            color: 'var(--text)',
                            fontSize: 13
                          }}
                        />
                        {formErrors.fullName && <div style={{ fontSize: 11, color: '#ef4444', marginTop: 4 }}>{formErrors.fullName}</div>}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div>
                          <input
                            type="tel"
                            placeholder="Số điện thoại *"
                            value={guestForm.phoneNumber}
                            onChange={(e) => setGuestForm({ ...guestForm, phoneNumber: e.target.value })}
                            style={{
                              width: '100%',
                              height: 42,
                              padding: '0 14px',
                              borderRadius: 8,
                              background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                              border: formErrors.phoneNumber ? '1px solid #ef4444' : '1px solid var(--line)',
                              color: 'var(--text)',
                              fontSize: 13
                            }}
                          />
                          {formErrors.phoneNumber && <div style={{ fontSize: 11, color: '#ef4444', marginTop: 4 }}>{formErrors.phoneNumber}</div>}
                        </div>

                        <div>
                          <input
                            type="email"
                            placeholder="Email nhận mã vé *"
                            value={guestForm.email}
                            onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                            style={{
                              width: '100%',
                              height: 42,
                              padding: '0 14px',
                              borderRadius: 8,
                              background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                              border: formErrors.email ? '1px solid #ef4444' : '1px solid var(--line)',
                              color: 'var(--text)',
                              fontSize: 13
                            }}
                          />
                          {formErrors.email && <div style={{ fontSize: 11, color: '#ef4444', marginTop: 4 }}>{formErrors.email}</div>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Methods */}
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, display: 'block', color: 'var(--text)' }}>
                    Phương thức thanh toán:
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10 }}>
                    {[
                      { key: 'VNPAY', name: 'VNPay Sandbox', desc: 'Thẻ ATM / QR' },
                      { key: 'MOCK_FALLBACK', name: 'Mock Test', desc: 'Mô phỏng 00/24' },
                      { key: 'MOMO', name: 'Ví MoMo', desc: 'Quét QR MoMo' },
                      { key: 'VIETQR', name: 'VietQR', desc: 'Ngân hàng 24/7' }
                    ].map((p) => {
                      const isPicked = selectedPayment === p.key
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setSelectedPayment(p.key)}
                          style={{
                            padding: '12px 8px',
                            borderRadius: 10,
                            border: isPicked ? '1.5px solid var(--gold)' : '1px solid var(--line)',
                            background: isPicked ? 'rgba(229, 169, 60, 0.1)' : 'color-mix(in srgb, var(--text) 3%, transparent)',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ fontSize: 13, fontWeight: 800, color: isPicked ? 'var(--gold)' : 'var(--text)' }}>
                            {p.name}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{p.desc}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Coupon / Voucher Section */}
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Icon name="tag" style={{ width: 14, height: 14, color: 'var(--gold)' }} />
                      Mã giảm giá / Voucher:
                    </span>
                    {user && (
                      <Link
                        to="/member"
                        target="_blank"
                        style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'none' }}
                      >
                        Đổi ưu đãi từ điểm thưởng &rarr;
                      </Link>
                    )}
                  </label>

                  {!user ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: 'rgba(229, 169, 60, 0.08)',
                        border: '1px dashed rgba(229, 169, 60, 0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12
                      }}
                    >
                      <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.45 }}>
                        Vui lòng <strong style={{ color: 'var(--text)' }}>đăng nhập tài khoản thành viên</strong> để áp dụng mã ưu đãi (mỗi mã dùng tối đa 1 lần/tài khoản).
                      </div>
                      <Link
                        to="/auth/login"
                        className="btn btn-ghost btn-sm"
                        style={{
                          height: 32,
                          padding: '0 12px',
                          borderRadius: 8,
                          border: '1px solid var(--gold)',
                          color: 'var(--gold)',
                          fontSize: 12,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center'
                        }}
                      >
                        Đăng nhập
                      </Link>
                    </div>
                  ) : !appliedCoupon ? (
                    <div>
                      {/* Voucher Mode Tabs */}
                      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                        <button
                          type="button"
                          onClick={() => setCouponTab('INPUT')}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: couponTab === 'INPUT' ? '1px solid var(--gold)' : '1px solid var(--line)',
                            background: couponTab === 'INPUT' ? 'rgba(229, 169, 60, 0.15)' : 'color-mix(in srgb, var(--text) 3%, transparent)',
                            color: couponTab === 'INPUT' ? 'var(--gold)' : 'var(--muted)',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          Nhập mã thủ công
                        </button>
                        <button
                          type="button"
                          onClick={() => setCouponTab('LIST')}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: couponTab === 'LIST' ? '1px solid var(--gold)' : '1px solid var(--line)',
                            background: couponTab === 'LIST' ? 'rgba(229, 169, 60, 0.15)' : 'color-mix(in srgb, var(--text) 3%, transparent)',
                            color: couponTab === 'LIST' ? 'var(--gold)' : 'var(--muted)',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span>Danh sách voucher</span>
                          {availableCoupons.length > 0 && (
                            <span
                              style={{
                                fontSize: 10,
                                background: 'var(--gold)',
                                color: '#000',
                                padding: '1px 6px',
                                borderRadius: 99,
                                fontWeight: 800
                              }}
                            >
                              {availableCoupons.length}
                            </span>
                          )}
                        </button>
                      </div>

                      {couponTab === 'INPUT' ? (
                        <div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input
                              type="text"
                              placeholder="Nhập mã voucher (VD: CINEM20, VIPMEMBER...)"
                              value={couponCodeInput}
                              onChange={(e) => {
                                setCouponCodeInput(e.target.value.toUpperCase())
                                if (couponError) setCouponError('')
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  handleApplyCoupon()
                                }
                              }}
                              style={{
                                flex: 1,
                                height: 42,
                                padding: '0 14px',
                                borderRadius: 8,
                                background: 'color-mix(in srgb, var(--text) 5%, transparent)',
                                border: couponError ? '1px solid #ef4444' : '1px solid var(--line)',
                                color: 'var(--text)',
                                fontSize: 13,
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                fontWeight: 600
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleApplyCoupon}
                              disabled={isApplyingCoupon || !couponCodeInput.trim()}
                              className="btn btn-ghost"
                              style={{
                                height: 42,
                                padding: '0 18px',
                                borderRadius: 8,
                                border: '1px solid var(--gold)',
                                color: 'var(--gold)',
                                fontWeight: 700,
                                fontSize: 13,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {isApplyingCoupon ? 'Đang kiểm tra...' : 'Áp dụng'}
                            </button>
                          </div>
                          {couponError && (
                            <div style={{ fontSize: 12, color: '#ef4444', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Icon name="x" style={{ width: 13, height: 13 }} />
                              {couponError}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          style={{
                            maxHeight: 180,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            paddingRight: 4
                          }}
                        >
                          {availableCoupons.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '16px', color: 'var(--muted)', fontSize: 12 }}>
                              Hiện không có mã giảm giá nào khả dụng
                            </div>
                          ) : (
                            availableCoupons.map((c) => {
                              const meetsMinOrder = subtotal >= (c.minOrderAmount || 0)
                              const isPercentage = c.discountType === 'PERCENTAGE'
                              const discountBadge = isPercentage ? `GIẢM ${c.discountValue}%` : `GIẢM ${vnd(c.discountValue)}`

                              return (
                                <div
                                  key={c.id || c.code}
                                  style={{
                                    padding: '10px 12px',
                                    borderRadius: 8,
                                    background: 'color-mix(in srgb, var(--text) 3%, transparent)',
                                    border: '1px solid var(--line)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 10
                                  }}
                                >
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                      <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--gold)', letterSpacing: '0.04em' }}>
                                        {c.code}
                                      </span>
                                      <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(229, 169, 60, 0.2)', color: 'var(--gold)', fontWeight: 700 }}>
                                        {discountBadge}
                                      </span>
                                    </div>
                                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {c.description || 'Ưu đãi đặt vé và bắp nước Cinem'}
                                    </div>
                                    {c.minOrderAmount > 0 && (
                                      <div style={{ fontSize: 10, color: meetsMinOrder ? 'var(--muted)' : '#ef4444', marginTop: 1 }}>
                                        Đơn tối thiểu: {vnd(c.minOrderAmount)} {!meetsMinOrder && '(chưa đủ)'}
                                      </div>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    disabled={!meetsMinOrder || isApplyingCoupon}
                                    onClick={() => handleApplyDirectly(c.code)}
                                    className="btn btn-ghost btn-sm"
                                    style={{
                                      height: 32,
                                      padding: '0 12px',
                                      borderRadius: 6,
                                      border: meetsMinOrder ? '1px solid var(--gold)' : '1px solid var(--line)',
                                      color: meetsMinOrder ? 'var(--gold)' : 'var(--muted)',
                                      fontWeight: 700,
                                      fontSize: 12,
                                      whiteSpace: 'nowrap',
                                      cursor: meetsMinOrder ? 'pointer' : 'not-allowed',
                                      opacity: meetsMinOrder ? 1 : 0.5
                                    }}
                                  >
                                    {isApplyingCoupon && couponCodeInput === c.code ? '...' : 'Áp dụng'}
                                  </button>
                                </div>
                              )
                            })
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--ink-green)', letterSpacing: '0.05em' }}>
                            {appliedCoupon.code}
                          </span>
                          <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'var(--ink-green)', color: '#000', fontWeight: 800 }}>
                            ĐÃ ÁP DỤNG
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                          {appliedCoupon.description || `Giảm ${vnd(appliedCoupon.discountAmount)}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="btn btn-ghost btn-sm"
                        style={{ color: '#ef4444', fontSize: 12, padding: '4px 8px', height: 'auto' }}
                      >
                        Gỡ mã
                      </button>
                    </div>
                  )}
                </div>

                {/* Total Summary Breakdown */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'color-mix(in srgb, var(--bg) 50%, transparent)',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    fontSize: 13
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                    <span>Tiền vé ({selectedSeats.length} vé):</span>
                    <span>{vnd(totalSeatAmount)}</span>
                  </div>
                  {totalFnbCount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                      <span>Tiền bắp nước ({totalFnbCount} món):</span>
                      <span>{vnd(totalFnbAmount)}</span>
                    </div>
                  )}
                  {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-green)', fontWeight: 600 }}>
                      <span>Ưu đãi voucher ({appliedCoupon.code}):</span>
                      <span>-{vnd(appliedCoupon.discountAmount)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Sticky Footer (Always pinned at bottom, never overflows offscreen) */}
              <div
                style={{
                  flexShrink: 0,
                  padding: '14px 20px 16px',
                  borderTop: '1px solid var(--line)',
                  background: 'color-mix(in srgb, var(--surface) 95%, transparent)',
                  backdropFilter: 'blur(10px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
                    Tổng thanh toán:
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--ink-green)',
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          padding: '1px 6px',
                          borderRadius: 99,
                          fontWeight: 700
                        }}
                      >
                        Tiết kiệm {vnd(appliedCoupon.discountAmount)}
                      </span>
                    )}
                    <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--gold)' }}>
                      {vnd(grandTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-gold"
                  style={{
                    width: '100%',
                    height: 46,
                    justifyContent: 'center',
                    fontSize: 15,
                    fontWeight: 800,
                    boxShadow: '0 4px 20px rgba(229, 169, 60, 0.35)'
                  }}
                >
                  {isSubmitting ? (
                    <span>Đang xử lý đơn đặt vé...</span>
                  ) : (
                    <span>Xác nhận & Thanh toán</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOOKING SUCCESS MODAL */}
      {isSuccessOpen && bookingResult && (
        <div
          className="overlay open"
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(5, 7, 12, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto'
          }}
        >
          <div
            style={{
              width: 'min(520px, 100%)',
              maxHeight: 'min(88vh, 720px)',
              margin: 'auto',
              borderRadius: 20,
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              overflowY: 'auto',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              padding: '28px 24px',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--ink-green)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16
              }}
            >
              <Icon name="check" style={{ width: 32, height: 32 }} />
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>Đặt vé thành công!</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 20 }}>
              Mã vé điện tử đã được gửi đến email <strong>{bookingResult.customerEmail}</strong>
            </p>

            {/* Order Code Box */}
            <div
              style={{
                background: 'rgba(229, 169, 60, 0.08)',
                border: '1px dashed var(--gold)',
                borderRadius: 14,
                padding: '16px',
                marginBottom: 20
              }}
            >
              <div style={{ fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                MÃ ĐẶT VÉ CINEM
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--gold)', letterSpacing: '0.08em', marginTop: 4 }}>
                {bookingResult.orderCode}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 8 }}>
                Phim: <strong>{bookingResult.movieTitle || seatMap?.movieTitle}</strong> &bull; Ghế:{' '}
                <strong>
                  {bookingResult.tickets && bookingResult.tickets.length > 0
                    ? bookingResult.tickets.map((t) => t.seatCode).join(', ')
                    : selectedSeats.map((s) => s.seatCode).join(', ')}
                </strong>
              </div>
              {bookingResult.fnbItems && bookingResult.fnbItems.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--gold)', marginTop: 4 }}>
                  Kèm bắp nước:{' '}
                  {bookingResult.fnbItems.map((i) => `${i.itemName} (×${i.quantity})`).join(', ')}
                </div>
              )}
              <div style={{ fontSize: 13, color: 'var(--text)', marginTop: 10, paddingTop: 10, borderTop: '1px dashed rgba(229, 169, 60, 0.3)' }}>
                Đã thanh toán:{' '}
                <strong style={{ color: 'var(--gold)', fontSize: 15 }}>{vnd(bookingResult.totalAmount)}</strong>
                {bookingResult.discountAmount > 0 && (
                  <span style={{ color: 'var(--ink-green)', fontSize: 12, marginLeft: 6 }}>
                    (Tiết kiệm {vnd(bookingResult.discountAmount)})
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate('/')}
                style={{ flex: 1, height: 44, justifyContent: 'center' }}
              >
                Về trang chủ
              </button>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => navigate('/my-tickets')}
                style={{ flex: 1, height: 44, justifyContent: 'center' }}
              >
                Xem vé điện tử
              </button>
            </div>
          </div>
        </div>
      )}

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
              Thời gian giữ ghế 5 phút của bạn đã hết. Các ghế bạn chọn đã được mở lại cho khách hàng khác.
            </p>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => navigate(`/booking/${showtimeId}`)}
              style={{ width: '100%', height: 46, fontSize: 15, fontWeight: 700, borderRadius: 12 }}
            >
              Quay lại
            </button>
          </div>
        </div>
      )}

      <Toast message={toastMessage} />
    </div>
  )
}

