import { useState, useCallback, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { loyaltyService } from '../../services/loyaltyService'
import { fnbService } from '../../services/fnbService'
import { useQuery } from '../../hooks/useQuery'
import { CustomerLayout } from '../../components/layout/CustomerLayout'
import { CustomSelect } from '../../components/common/CustomSelect'
import { Toast } from '../../components/common/Toast'
import { useToast } from '../../hooks/useToast'
import { Icon } from '../../components/common/Icons'
import { vnd } from '../../services/mockData'
import '../../styles/member-profile.css'

const VOUCHER_SORT_OPTIONS = [
  { value: 'EXPIRING_SOON', label: 'Sắp hết hạn trước' },
  { value: 'HIGHEST_DISCOUNT', label: 'Ưu đãi cao nhất' },
  { value: 'LOWEST_MIN_ORDER', label: 'Đơn tối thiểu thấp nhất' },
  { value: 'NEWEST', label: 'Mới nhất' }
]

const MS_PER_DAY = 24 * 60 * 60 * 1000

function getEffectiveSavings(coupon) {
  if (!coupon) return 0
  if (coupon.discountType === 'PERCENTAGE') {
    if (coupon.maxDiscountAmount != null && coupon.maxDiscountAmount > 0) {
      return coupon.maxDiscountAmount
    }
    const base = Math.max(coupon.minOrderAmount || 0, 150000)
    return Math.round((base * (coupon.discountValue || 0)) / 100)
  }
  return coupon.discountValue || 0
}

function getExpiryTimestamp(coupon) {
  if (!coupon?.expiresAt) return Number.POSITIVE_INFINITY
  const parsed = Date.parse(coupon.expiresAt)
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed
}

function sortVouchers(list, sortBy) {
  if (!Array.isArray(list) || list.length <= 1 || sortBy === 'NEWEST') {
    return list || []
  }

  return [...list].sort((a, b) => {
    if (sortBy === 'EXPIRING_SOON') {
      const diff = getExpiryTimestamp(a) - getExpiryTimestamp(b)
      if (diff !== 0) return diff
      return getEffectiveSavings(b) - getEffectiveSavings(a)
    }

    if (sortBy === 'HIGHEST_DISCOUNT') {
      const savingsDiff = getEffectiveSavings(b) - getEffectiveSavings(a)
      if (savingsDiff !== 0) return savingsDiff
      const valueDiff = (b.discountValue || 0) - (a.discountValue || 0)
      if (valueDiff !== 0) return valueDiff
      return getExpiryTimestamp(a) - getExpiryTimestamp(b)
    }

    if (sortBy === 'LOWEST_MIN_ORDER') {
      const minDiff = (a.minOrderAmount || 0) - (b.minOrderAmount || 0)
      if (minDiff !== 0) return minDiff
      return getEffectiveSavings(b) - getEffectiveSavings(a)
    }

    return 0
  })
}

function formatTime(isoString) {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return isoString
  }
}

export function MemberProfilePage() {
  const { user, refreshLoyalty, syncLoyalty } = useAuth()
  const [toastMessage, showToast] = useToast()
  const [redeemedCoupon, setRedeemedCoupon] = useState(null)
  const [redeemingId, setRedeemingId] = useState(null)
  const [copiedCode, setCopiedCode] = useState('')

  // Tab state: 'REWARDS' | 'MY_VOUCHERS' | 'HISTORY'
  const [activeTab, setActiveTab] = useState('REWARDS')
  const [voucherSort, setVoucherSort] = useState('EXPIRING_SOON')
  const [nowMs] = useState(() => Date.now())

  const userId = user?.id
  const profileFetcher = useCallback(
    () => loyaltyService.getMyProfile(),
    []
  )
  const { data: profile, error: profileError, loading, reload } = useQuery(profileFetcher, {
    enabled: Boolean(userId)
  })

  // Keep Navbar / AuthContext loyalty badge in sync with freshly fetched profile
  useEffect(() => {
    if (profile && syncLoyalty) {
      syncLoyalty(profile)
    }
  }, [profile, syncLoyalty])

  const couponsFetcher = useCallback(
    () => (userId ? fnbService.getCoupons() : Promise.resolve([])),
    [userId]
  )
  const { data: couponsData, loading: loadingCoupons, reload: reloadCoupons } = useQuery(couponsFetcher)
  const coupons = useMemo(() => couponsData || [], [couponsData])
  const sortedCoupons = useMemo(
    () => sortVouchers(coupons, voucherSort),
    [coupons, voucherSort]
  )

  const tier = (profile?.membershipTier || 'SILVER').toUpperCase()
  const points = profile?.currentPoints != null ? profile.currentPoints : 0
  const tierClass = tier === 'PLATINUM' ? 'tier-platinum' : tier === 'GOLD' ? 'tier-gold' : 'tier-silver'

  const handleRedeem = async (reward) => {
    if (points < reward.pointsCost) {
      showToast(`Bạn cần thêm ${reward.pointsCost - points} điểm để đổi ưu đãi này`)
      return
    }

    try {
      setRedeemingId(reward.id)
      const res = await loyaltyService.redeemReward(reward.id)
      setRedeemedCoupon(res)
      showToast('Đổi ưu đãi thành công!')
      reload()
      reloadCoupons()
      if (refreshLoyalty) refreshLoyalty()
    } catch (err) {
      showToast(err?.response?.data?.message || err?.message || 'Không thể đổi ưu đãi. Vui lòng thử lại sau.')
    } finally {
      setRedeemingId(null)
    }
  }

  const handleCopyCode = (code) => {
    if (!code) return
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    showToast(`Đã sao chép mã ${code} vào clipboard!`)
    setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2500)
  }

  return (
    <CustomerLayout>
      <div className="member-profile-container">
        {/* Header Title */}
        <header className="member-header">
          <div className="member-title-row">
            <div>
              <h1 className="member-title">Thành Viên & Điểm Thưởng</h1>
              <p className="member-subtitle">
                Tích lũy 5% giá trị mọi đơn vé đã thanh toán để thăng hạng và đổi voucher độc quyền tại Cinem Luxe.
              </p>
            </div>
          </div>
        </header>

        {loading && !profile ? (
          <div className="state-box" aria-busy="true">
            <div className="spinner-border text-gold" role="status" />
            <p>Đang tải thông tin thành viên...</p>
          </div>
        ) : profileError && !profile ? (
          <div className="state-box" role="alert">
            <strong>Không tải được thông tin thành viên</strong>
            <p>Vui lòng kiểm tra kết nối hoặc đăng nhập lại rồi thử lại.</p>
            <button type="button" className="btn btn-gold" onClick={reload}>
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {/* 1. Virtual Metal Membership Card */}
            <div className="member-card-wrapper">
              <div className={`metal-card ${tierClass}`}>
                <div className="card-header-row">
                  <div className="card-brand">
                    <span>★ CINEM LUXE</span>
                  </div>
                  <span className="tier-tag-pill">{tier} MEMBER</span>
                </div>

                <div className="card-chip-row">
                  <div className="card-chip" />
                  <span className="card-nfc-symbol">📶</span>
                </div>

                <div className="card-middle-row">
                  <div className="card-member-code">
                    CNM-{String(profile?.userId || '0000').padStart(4, '0')}-VIP
                  </div>
                  <div className="card-points-display">
                    <span className="points-big">{points.toLocaleString('vi-VN')}</span>
                    <span className="points-label">ĐIỂM THƯỞNG</span>
                  </div>
                </div>

                <div className="card-footer-row">
                  <div>
                    <div className="holder-label">Chủ thẻ</div>
                    <div className="holder-name">{profile?.fullName || user?.fullName || 'Khách Hàng'}</div>
                  </div>
                  <div className="holder-since">
                    Gia nhập: <strong>2026</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Tier Roadmap & Benefits */}
            <div className="tier-progress-card">
              <div className="tier-progress-header">
                <span className="tier-progress-title">
                  <Icon name="award" />
                  Tiến trình thăng hạng
                </span>
                <span className="tier-progress-badge">
                  {profile?.nextTier
                    ? `Cần thêm ${profile?.pointsToNextTier} điểm để lên ${profile?.nextTier}`
                    : 'Bạn đã đạt cấp độ thành viên cao nhất!'}
                </span>
              </div>

              <div className="progress-track" aria-label={`Tiến trình ${profile?.progressPercentage || 0}%`}>
                <div
                  className="progress-bar-fill"
                  style={{ width: `${Math.min(100, Math.max(5, profile?.progressPercentage || 0))}%` }}
                />
              </div>

              <p className="progress-caption">
                {profile?.nextTier
                  ? `Hiện có ${points} điểm (${profile?.progressPercentage}% hướng tới đặc quyền ${profile?.nextTier}). Tích 5% tiền vé thực trả (1.000đ thưởng = 1 điểm, khoảng 20.000đ = 1 điểm).`
                  : 'Hạng Bạch Kim (Platinum) — Tận hưởng trọn vẹn mọi quyền lợi VIP nhất tại toàn bộ cụm rạp Cinem.'}
              </p>

              {/* Current Tier Benefits List */}
              {profile?.tierBenefits && profile.tierBenefits.length > 0 && (
                <div className="tier-benefits-list">
                  {profile.tierBenefits.map((benefit, idx) => (
                    <div key={idx} className="benefit-item">
                      <span className="benefit-icon">✓</span>
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Member Tabs Navigation */}
            <div className="member-tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'REWARDS'}
                className={`member-tab-btn ${activeTab === 'REWARDS' ? 'active' : ''}`}
                onClick={() => setActiveTab('REWARDS')}
              >
                <Icon name="gift" />
                <span>Đổi ưu đãi</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'MY_VOUCHERS'}
                className={`member-tab-btn ${activeTab === 'MY_VOUCHERS' ? 'active' : ''}`}
                onClick={() => setActiveTab('MY_VOUCHERS')}
              >
                <Icon name="ticket" />
                <span>Danh sách voucher</span>
                {coupons.length > 0 && (
                  <span className="tab-count-pill">{coupons.length}</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'HISTORY'}
                className={`member-tab-btn ${activeTab === 'HISTORY' ? 'active' : ''}`}
                onClick={() => setActiveTab('HISTORY')}
              >
                <Icon name="clock" />
                <span>Lịch sử tích điểm</span>
              </button>
            </div>

            {/* TAB 1: Redeem Rewards Store */}
            {activeTab === 'REWARDS' && (
              <section className="rewards-section" aria-labelledby="rewardsStoreTitle">
                <div className="section-title-row">
                  <h2 id="rewardsStoreTitle" className="section-h2">
                    Đổi Điểm Lấy Ưu Đãi
                  </h2>
                  <p className="section-subhead">
                    Đổi điểm thưởng tích lũy lấy mã giảm giá vé phim và bắp nước áp dụng trực tiếp tại bước thanh toán.
                  </p>
                </div>

                <div className="rewards-grid">
                  {profile?.availableRewards?.map((reward) => {
                    const canRedeem = points >= reward.pointsCost
                    const isRedeeming = redeemingId === reward.id

                    return (
                      <div key={reward.id} className="reward-card">
                        {reward.badge && <span className="reward-badge-tag">{reward.badge}</span>}

                        <div>
                          <div className="reward-cost-badge">
                            {reward.pointsCost} <small>điểm</small>
                          </div>
                          <h3 className="reward-card-title">{reward.title}</h3>
                          <p className="reward-card-desc">{reward.description}</p>
                        </div>

                        <button
                          type="button"
                          className="btn-redeem"
                          disabled={!canRedeem || isRedeeming}
                          onClick={() => handleRedeem(reward)}
                        >
                          {isRedeeming ? 'Đang đổi...' : canRedeem ? 'Đổi Ngay' : `Cần ${reward.pointsCost} điểm`}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* TAB 2: My Vouchers / Active Coupons List */}
            {activeTab === 'MY_VOUCHERS' && (
              <section className="my-vouchers-section" aria-label="Danh sách voucher khả dụng">
                <div className="vouchers-section-head">
                  <div className="section-title-row">
                    <h2 className="section-h2">Kho Voucher Khả Dụng</h2>
                    <p className="section-subhead">
                      Các mã giảm giá và voucher quà tặng của bạn. Sao chép mã và nhập tại bước xác nhận thanh toán vé để nhận ưu đãi.
                    </p>
                  </div>

                  {coupons.length > 1 && (
                    <div className="vouchers-sort-control">
                      <span className="vouchers-sort-label" id="voucherSortLabel">
                        Sắp xếp:
                      </span>
                      <div className="vouchers-sort-select">
                        <CustomSelect
                          id="voucherSortSelect"
                          value={voucherSort}
                          onChange={setVoucherSort}
                          options={VOUCHER_SORT_OPTIONS}
                          placeholder="Sắp xếp voucher"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {loadingCoupons ? (
                  <div className="state-box" aria-busy="true">
                    <div className="spinner-border text-gold" role="status" />
                    <p>Đang tải danh sách voucher...</p>
                  </div>
                ) : sortedCoupons.length === 0 ? (
                  <div className="txns-history-card">
                    <div className="txns-empty-state">
                      Bạn chưa có voucher nào. Hãy đổi điểm thưởng tích lũy hoặc chờ các chương trình khuyến mãi từ Cinem nhé!
                    </div>
                  </div>
                ) : (
                  <div className="member-vouchers-grid">
                    {sortedCoupons.map((c) => {
                      const isPercentage = c.discountType === 'PERCENTAGE'
                      const isPersonal = c.userId != null
                      const isCopied = copiedCode === c.code
                      const discountBadge = isPercentage ? `GIẢM ${c.discountValue}%` : `GIẢM ${vnd(c.discountValue)}`
                      const expiryMs = getExpiryTimestamp(c)
                      const daysLeft = Number.isFinite(expiryMs)
                        ? Math.ceil((expiryMs - nowMs) / MS_PER_DAY)
                        : null
                      const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7

                      return (
                        <div
                          key={c.id || c.code}
                          className="member-voucher-ticket"
                        >
                          <div className="voucher-ticket-body">
                            <div className="voucher-ticket-top">
                              <div className="voucher-code-group">
                                <span className="voucher-ticket-code">{c.code}</span>
                                {isPersonal && (
                                  <span className="voucher-personal-pill">Độc quyền</span>
                                )}
                              </div>
                              <span className="voucher-ticket-badge">
                                {discountBadge}
                              </span>
                            </div>
                            <p className="voucher-ticket-desc">{c.description || 'Ưu đãi dành cho thành viên Cinem Luxe'}</p>
                            <div className="voucher-ticket-meta">
                              {isPercentage && c.maxDiscountAmount > 0 && (
                                <span>&bull; Giảm tối đa: <strong>{vnd(c.maxDiscountAmount)}</strong></span>
                              )}
                              {c.minOrderAmount > 0 && (
                                <span>&bull; Đơn tối thiểu: <strong>{vnd(c.minOrderAmount)}</strong></span>
                              )}
                              {c.expiresAt && (
                                <span className="voucher-expiry-line">
                                  &bull; Hạn sử dụng: <strong>{formatTime(c.expiresAt)}</strong>
                                  {isExpiringSoon && (
                                    <span className="voucher-expiring-pill">
                                      {daysLeft <= 1 ? 'Hết hạn hôm nay' : `Còn ${daysLeft} ngày`}
                                    </span>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="voucher-ticket-perforation" aria-hidden="true" />

                          <div className="voucher-ticket-actions">
                            <button
                              type="button"
                              className={`btn-copy-voucher ${isCopied ? 'is-copied' : ''}`}
                              onClick={() => handleCopyCode(c.code)}
                            >
                              <Icon name={isCopied ? 'check' : 'tag'} style={{ width: 14, height: 14 }} />
                              <span>{isCopied ? 'Đã sao chép' : 'Sao chép mã'}</span>
                            </button>
                            <Link to="/movies" className="btn-use-voucher">
                              <span>Đặt vé ngay</span>
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: Transactions History (Ledger) */}
            {activeTab === 'HISTORY' && (
              <div className="txns-history-card">
                <div className="tier-progress-title">
                  <Icon name="clock" />
                  Lịch sử biến động điểm
                </div>

                <div className="txns-feed">
                  {!profile?.transactions || profile.transactions.length === 0 ? (
                    <div className="txns-empty-state">Chưa có giao dịch biến động điểm nào được ghi nhận.</div>
                  ) : (
                    profile.transactions.map((txn) => {
                      const isPositive = txn.pointDelta > 0
                      return (
                        <div key={txn.txnId} className="txn-row">
                          <div className="txn-info-col">
                            <span className="txn-reason">{txn.reason}</span>
                            <span className="txn-time">{formatTime(txn.transactionTime)}</span>
                          </div>
                          <span className={`txn-delta-badge ${isPositive ? 'earned' : 'spent'}`}>
                            {isPositive ? `+${txn.pointDelta}` : txn.pointDelta} điểm
                          </span>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* 5. Voucher Code Reveal Modal */}
        {redeemedCoupon && (
          <div className="redeem-modal-overlay" role="dialog" aria-modal="true">
            <div className="redeem-modal-dialog">
              <div className="modal-celebrate-icon">🎉</div>
              <h3 className="redeem-modal-title">Đổi Ưu Đãi Thành Công!</h3>
              <p className="redeem-modal-desc">
                Bạn đã đổi <strong>{redeemedCoupon.pointsDeducted} điểm</strong> để nhận{' '}
                <strong>{redeemedCoupon.title}</strong>.
              </p>

              <div className="coupon-code-reveal-box">
                <span className="coupon-code-text">{redeemedCoupon.voucherCode}</span>
                <button
                  type="button"
                  className="btn-copy-code"
                  onClick={() => handleCopyCode(redeemedCoupon.voucherCode)}
                >
                  {copiedCode === redeemedCoupon.voucherCode ? '✓ Đã chép' : 'Sao chép'}
                </button>
              </div>

              <p className="modal-notice-text">
                Mã giảm giá có hiệu lực trong vòng 30 ngày. Hãy nhập mã này tại bước thanh toán để được khấu trừ!
              </p>

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setRedeemedCoupon(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        <Toast message={toastMessage} />
      </div>
    </CustomerLayout>
  )
}
