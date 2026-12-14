import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icons'
import { vnd, FNB as FALLBACK_FNB } from '../../services/mockData'
import { fnbService } from '../../services/fnbService'
import { useAuth } from '../../hooks/useAuth'

export function FnbDrawer({ isOpen, onClose, onAddOrder }) {
  const { user } = useAuth()

  const [step, setStep] = useState('SELECT') // 'SELECT' | 'CHECKOUT' | 'SUCCESS'
  const [items, setItems] = useState([])
  const [cart, setCart] = useState({})
  const [isLoadingItems, setIsLoadingItems] = useState(false)

  // Guest form
  const [guestForm, setGuestForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: ''
  })
  const [formErrors, setFormErrors] = useState({})

  // Coupon
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)

  // Payment & Order
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [orderResult, setOrderResult] = useState(null)

  // Fetch F&B items from backend
  useEffect(() => {
    if (!isOpen) return

    let isMounted = true

    fnbService
      .getItems()
      .then((data) => {
        if (isMounted) {
          if (data && data.length > 0) {
            setItems(
              data.map((item) => ({
                id: item.id,
                name: item.itemName,
                price: item.unitPrice,
                type: item.itemType,
                img: item.imageUrl || 'https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&q=80',
                stock: item.stockQuantity
              }))
            )
          } else {
            setItems(FALLBACK_FNB)
          }
        }
      })
      .catch(() => {
        if (isMounted) {
          setItems(FALLBACK_FNB)
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingItems(false)
      })

    return () => {
      isMounted = false
    }
  }, [isOpen])

  // Reset drawer state when closed
  const handleClose = () => {
    onClose()
    setTimeout(() => {
      setStep('SELECT')
      setCart({})
      setAppliedCoupon(null)
      setCouponCode('')
      setCouponError('')
      setOrderError('')
      setOrderResult(null)
      setFormErrors({})
    }, 300)
  }

  if (!isOpen) return null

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

  const subtotal = items.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price, 0)
  const totalCount = Object.values(cart).reduce((a, b) => a + b, 0)
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0
  const finalTotal = Math.max(0, subtotal - discountAmount)

  // Apply Coupon
  const handleApplyCoupon = async (e) => {
    e.preventDefault()
    if (!user) {
      setCouponError('Vui lòng đăng nhập tài khoản thành viên để sử dụng mã ưu đãi.')
      return
    }
    if (!couponCode.trim()) {
      setCouponError('Vui lòng nhập mã ưu đãi.')
      return
    }

    setIsApplyingCoupon(true)
    setCouponError('')

    try {
      const res = await fnbService.validateCoupon(couponCode.trim(), subtotal)
      setAppliedCoupon(res)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Mã ưu đãi không hợp lệ.'
      setCouponError(msg)
      setAppliedCoupon(null)
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
  }

  // Validate Guest Form
  const validateGuest = () => {
    const errs = {}
    if (!guestForm.fullName.trim()) errs.fullName = 'Vui lòng nhập họ và tên'
    if (!guestForm.phoneNumber.trim()) {
      errs.phoneNumber = 'Vui lòng nhập số điện thoại'
    } else if (!/^(0[3|5|7|8|9])+([0-9]{8})$/.test(guestForm.phoneNumber.trim())) {
      errs.phoneNumber = 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03,05,07,08,09)'
    }
    if (!guestForm.email.trim()) {
      errs.email = 'Vui lòng nhập email nhận vé/hóa đơn'
    } else if (!/\S+@\S+\.\S+/.test(guestForm.email.trim())) {
      errs.email = 'Định dạng email không hợp lệ'
    }
    setFormErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Submit Order
  const handleCheckoutSubmit = async () => {
    if (!user && !validateGuest()) {
      return
    }

    setIsSubmitting(true)
    setOrderError('')

    const orderItems = Object.entries(cart).map(([itemId, qty]) => ({
      itemId: Number(itemId),
      quantity: qty
    }))

    const payload = {
      guestName: !user ? guestForm.fullName.trim() : null,
      guestPhone: !user ? guestForm.phoneNumber.trim() : null,
      guestEmail: !user ? guestForm.email.trim() : null,
      couponCode: user && appliedCoupon ? appliedCoupon.code : null,
      paymentMethod: 'MOMO',
      items: orderItems
    }

    try {
      const result = await fnbService.createOrder(payload)
      setOrderResult(result)
      setStep('SUCCESS')
      if (onAddOrder) onAddOrder(totalCount)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Không thể tạo đơn hàng bắp nước. Vui lòng thử lại.'
      setOrderError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Đặt bắp nước Cinem"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="drawer" style={{ display: 'flex', flexDirection: 'column' }}>
        {/* Drawer Header */}
        <div className="drawer-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step === 'CHECKOUT' && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setStep('SELECT')}
                aria-label="Quay lại"
                style={{ width: 32, height: 32 }}
              >
                <Icon name="chevron-left" />
              </button>
            )}
            <h3>
              {step === 'SELECT' && 'Đặt bắp nước'}
              {step === 'CHECKOUT' && 'Thanh toán'}
              {step === 'SUCCESS' && 'Xác nhận đơn'}
            </h3>
          </div>
          <button className="icon-btn" onClick={handleClose} aria-label="Đóng">
            <Icon name="x" />
          </button>
        </div>

        {/* STEP 1: SELECT ITEMS */}
        {step === 'SELECT' && (
          <>
            <div className="drawer-list" style={{ flex: 1, overflowY: 'auto' }}>
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 4,
                  background: 'rgba(212, 175, 55, 0.08)',
                  border: '1px solid rgba(212, 175, 55, 0.25)',
                  fontSize: 12,
                  color: 'var(--gold)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 8
                }}
              >
                <Icon name="pin" />
                <span>Nhận trực tiếp tại <strong>Quầy Concession Bar &mdash; Rạp Cinem</strong></span>
              </div>

              {isLoadingItems ? (
                <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải menu bắp nước...
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="fnb">
                    <img src={item.img} alt={item.name} />
                    <div>
                      <strong>{item.name}</strong>
                      <small>{vnd(item.price)}</small>
                    </div>
                    <div className="qty">
                      <button
                        type="button"
                        onClick={() => handleDec(item.id)}
                        aria-label={`Bớt ${item.name}`}
                        disabled={!cart[item.id]}
                      >
                        −
                      </button>
                      <span>{cart[item.id] || 0}</span>
                      <button
                        type="button"
                        onClick={() => handleInc(item.id)}
                        aria-label={`Thêm ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="drawer-foot">
              <div className="drawer-total">
                <span>Tạm tính ({totalCount} món)</span>
                <strong>{vnd(subtotal)}</strong>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => setStep('CHECKOUT')}
                disabled={totalCount === 0}
                style={{ width: '100%', height: 48, justifyContent: 'center', fontSize: 15 }}
              >
                Tiến hành đặt & Thanh toán &rarr;
              </button>
            </div>
          </>
        )}

        {/* STEP 2: CHECKOUT (GUEST / MEMBER + MOMO + COUPON) */}
        {step === 'CHECKOUT' && (
          <>
            <div className="drawer-list" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
              {/* Member Recognized Badge or Guest Input Form */}
              {user ? (
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 16,
                    background: 'linear-gradient(135deg, #161b26 0%, #0c0f17 100%)',
                    border: '1px solid rgba(212, 175, 55, 0.45)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                    marginBottom: 18
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      ★ Cinem Privilege Club
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 99,
                        background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                        color: '#000',
                        fontWeight: 800,
                        letterSpacing: '0.05em'
                      }}
                    >
                      MEMBER
                    </span>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
                    {user.fullName || 'Khách hàng'}
                  </div>
                  <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.65)', marginTop: 2 }}>
                    {user.email} {user.phoneNumber && `• ${user.phoneNumber}`}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      color: '#d6b95aff',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    <span>Tích lũy ngay 5% điểm thưởng cho đơn bắp nước này</span>
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 10 }}>
                    Thông tin người nhận (Khách vãng lai)
                  </div>

                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label style={{ fontSize: 12 }}>Họ và tên *</label>
                    <div className="input-with-icon">
                      <input
                        type="text"
                        placeholder="VD: Nguyễn Văn A"
                        value={guestForm.fullName}
                        onChange={(e) => setGuestForm({ ...guestForm, fullName: e.target.value })}
                        style={{ height: 42, fontSize: 13 }}
                      />
                    </div>
                    {formErrors.fullName && (
                      <span style={{ color: 'var(--ink-red)', fontSize: 11 }}>{formErrors.fullName}</span>
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label style={{ fontSize: 12 }}>Số điện thoại *</label>
                    <div className="input-with-icon">
                      <input
                        type="tel"
                        placeholder="VD: 0912345678"
                        value={guestForm.phoneNumber}
                        onChange={(e) => setGuestForm({ ...guestForm, phoneNumber: e.target.value })}
                        style={{ height: 42, fontSize: 13 }}
                      />
                    </div>
                    {formErrors.phoneNumber && (
                      <span style={{ color: 'var(--ink-red)', fontSize: 11 }}>{formErrors.phoneNumber}</span>
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12 }}>Email nhận biên nhận *</label>
                    <div className="input-with-icon">
                      <input
                        type="email"
                        placeholder="VD: name@gmail.com"
                        value={guestForm.email}
                        onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                        style={{ height: 42, fontSize: 13 }}
                      />
                    </div>
                    {formErrors.email && (
                      <span style={{ color: 'var(--ink-red)', fontSize: 11 }}>{formErrors.email}</span>
                    )}
                  </div>
                </div>
              )}

              {/* Payment Method: MoMo */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
                  Phương thức thanh toán
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(165, 0, 100, 0.1)',
                    border: '1.5px solid #a50064',
                    cursor: 'pointer'
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: '#a50064',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontWeight: 900,
                      fontSize: 14
                    }}
                  >
                    M
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Ví MoMo</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      Thanh toán an toàn, quét mã tiện lợi qua MoMo
                    </div>
                  </div>
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      border: '5px solid #a50064',
                      background: '#fff'
                    }}
                  />
                </div>
              </div>

              {/* Coupon Code Section */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
                  Mã giảm giá / Voucher
                </div>
                {!user ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: 'rgba(229, 169, 60, 0.08)',
                      border: '1px dashed rgba(229, 169, 60, 0.45)'
                    }}
                  >
                    <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.45 }}>
                      Vui lòng <strong style={{ color: 'var(--text)' }}>đăng nhập tài khoản thành viên</strong> để áp dụng mã ưu đãi (tối đa 1 lần/mã).
                    </div>
                    <Link
                      to="/auth/login"
                      onClick={onClose}
                      className="btn btn-outline"
                      style={{
                        height: 34,
                        padding: '0 12px',
                        fontSize: 12,
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        textDecoration: 'none'
                      }}
                    >
                      Đăng nhập
                    </Link>
                  </div>
                ) : appliedCoupon ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.4)'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-green)' }}>
                        🎉 Mã: {appliedCoupon.code} (-{vnd(appliedCoupon.discountAmount)})
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {appliedCoupon.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--ink-red)',
                        fontSize: 12,
                        cursor: 'pointer',
                        fontWeight: 600
                      }}
                    >
                      Gỡ bỏ
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Nhập mã (VD: CINEM20)"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      style={{
                        flex: 1,
                        height: 42,
                        borderRadius: 10,
                        border: '1px solid var(--line)',
                        background: 'var(--bg)',
                        padding: '0 12px',
                        color: 'var(--text)',
                        fontSize: 13
                      }}
                    />
                    <button
                      type="submit"
                      className="btn btn-outline"
                      disabled={isApplyingCoupon}
                      style={{ height: 42, padding: '0 16px', fontSize: 13 }}
                    >
                      {isApplyingCoupon ? '...' : 'Áp dụng'}
                    </button>
                  </form>
                )}
                {couponError && (
                  <div style={{ color: 'var(--ink-red)', fontSize: 12, marginTop: 6 }}>
                    {couponError}
                  </div>
                )}
              </div>

              {/* Order Error */}
              {orderError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: 'var(--ink-red)',
                    fontSize: 13,
                    marginBottom: 14
                  }}
                >
                  {orderError}
                </div>
              )}
            </div>

            {/* Footer Summary & Pay Button */}
            <div className="drawer-foot">
              <div style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}>
                  <span>Tạm tính</span>
                  <span>{vnd(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink-green)' }}>
                    <span>Giảm giá ({appliedCoupon?.code})</span>
                    <span>-{vnd(discountAmount)}</span>
                  </div>
                )}
                <div className="drawer-total" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                  <span>Tổng thanh toán</span>
                  <strong>{vnd(finalTotal)}</strong>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-gold"
                onClick={handleCheckoutSubmit}
                disabled={isSubmitting}
                style={{ width: '100%', height: 48, justifyContent: 'center', fontSize: 15 }}
              >
                {isSubmitting ? 'Đang kết nối MoMo...' : 'Thanh toán qua MoMo'}
              </button>
            </div>
          </>
        )}

        {/* STEP 3: SUCCESS CONFIRMATION */}
        {step === 'SUCCESS' && orderResult && (
          <div
            style={{
              flex: 1,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'rgba(212, 175, 55, 0.15)',
                border: '2px solid var(--gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--gold)',
                fontSize: 28,
                marginBottom: 16
              }}
            >
              <Icon name="check" />
            </div>

            <h4 style={{ fontSize: 22, fontWeight: 900, marginBottom: 8, color: 'var(--text)' }}>
              Đặt Bắp Nước Thành Công!
            </h4>
            <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 20, maxWidth: 320 }}>
              Cảm ơn bạn! Đơn bắp nước đã được thanh toán qua MoMo và sẵn sàng tại quầy.
            </p>

            {/* Receipt Box */}
            <div
              style={{
                width: '100%',
                background: 'var(--bg)',
                border: '1px dashed var(--gold)',
                borderRadius: 16,
                padding: '16px 20px',
                marginBottom: 24,
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>Mã biên nhận nhận món:</span>
                <strong style={{ fontSize: 16, color: 'var(--gold)', letterSpacing: 1 }}>
                  {orderResult.posReceiptCode}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: 'var(--muted)' }}>Người nhận:</span>
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>{orderResult.customerName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: 'var(--muted)' }}>Điện thoại:</span>
                <span style={{ color: 'var(--text)' }}>{orderResult.customerPhone || '---'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: 'var(--muted)' }}>Hình thức:</span>
                <span style={{ color: 'var(--ink-pink)', fontWeight: 700 }}>MoMo E-Wallet</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, borderTop: '1px solid var(--line)', paddingTop: 8, marginTop: 8 }}>
                <span style={{ fontWeight: 700 }}>Tổng tiền đã thanh toán:</span>
                <strong style={{ color: 'var(--gold)' }}>{vnd(orderResult.totalAmount)}</strong>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(212, 175, 55, 0.08)',
                fontSize: 12,
                color: 'var(--gold)',
                marginBottom: 24,
                lineHeight: 1.5
              }}
            >
              🍿 Vui lòng đọc mã <strong>{orderResult.posReceiptCode}</strong> tại <strong>Quầy Concession Bar &mdash; Rạp Cinem</strong> để nhận bắp nước nóng giòn trước giờ chiếu!
            </div>

            <button
              type="button"
              className="btn btn-gold"
              onClick={handleClose}
              style={{ width: '100%', height: 48, justifyContent: 'center' }}
            >
              Hoàn tất & Quay về trang chủ
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
