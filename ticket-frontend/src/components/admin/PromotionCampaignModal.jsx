import { useEffect, useState } from 'react'
import { CustomSelect } from '../common/CustomSelect'
import '../../styles/admin.css'

const DISCOUNT_TYPE_OPTIONS = [
  { value: 'PERCENTAGE', label: 'Phần trăm (%)' },
  { value: 'FIXED_AMOUNT', label: 'Số tiền cố định (VNĐ)' }
]

const APPLICABLE_CHANNELS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả kênh (Web Đặt Vé & Bắp Nước)' },
  { value: 'WEB_BOOKING', label: 'Chỉ Web Đặt Vé (UC04)' },
  { value: 'CONCESSION_POS', label: 'Chỉ Quầy / Đơn Bắp Nước (UC16)' }
]

function toLocalDateTimeInput(isoValue) {
  if (!isoValue) return ''
  const date = new Date(isoValue)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function defaultDates() {
  const now = new Date()
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  return {
    startsAt: toLocalDateTimeInput(now.toISOString()),
    expiresAt: toLocalDateTimeInput(expires.toISOString())
  }
}

export function PromotionCampaignModal({ campaign, busy = false, serverError = '', onClose, onSubmit }) {
  const isEditing = Boolean(campaign)
  const defaults = defaultDates()

  const [campaignName, setCampaignName] = useState(campaign?.campaignName ?? '')
  const [code, setCode] = useState(campaign?.code ?? '')
  const [description, setDescription] = useState(campaign?.description ?? '')
  const [discountType, setDiscountType] = useState(campaign?.discountType ?? 'PERCENTAGE')
  const [discountValue, setDiscountValue] = useState(
    campaign?.discountValue != null ? String(campaign.discountValue) : '20'
  )
  const [minOrderAmount, setMinOrderAmount] = useState(
    campaign?.minOrderAmount != null ? String(campaign.minOrderAmount) : '0'
  )
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(
    campaign?.maxDiscountAmount != null ? String(campaign.maxDiscountAmount) : ''
  )
  const [startsAt, setStartsAt] = useState(
    campaign?.startsAt ? toLocalDateTimeInput(campaign.startsAt) : defaults.startsAt
  )
  const [expiresAt, setExpiresAt] = useState(
    campaign?.expiresAt ? toLocalDateTimeInput(campaign.expiresAt) : defaults.expiresAt
  )
  const [usageLimit, setUsageLimit] = useState(
    campaign?.usageLimit != null ? String(campaign.usageLimit) : ''
  )
  const [applicableChannels, setApplicableChannels] = useState(
    campaign?.applicableChannels ?? 'ALL'
  )
  const [bannerUrl, setBannerUrl] = useState(campaign?.bannerUrl ?? '')
  const [isFeaturedHero, setIsFeaturedHero] = useState(campaign?.isFeaturedHero ?? false)
  const [displayOrder, setDisplayOrder] = useState(
    campaign?.displayOrder != null ? String(campaign.displayOrder) : '0'
  )
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const handleSubmit = (e) => {
    e.preventDefault()
    setValidationError('')

    const cleanName = campaignName.trim()
    const cleanCode = code.trim().toUpperCase()
    if (!cleanName) {
      setValidationError('Vui lòng nhập tên chiến dịch khuyến mãi.')
      return
    }
    if (!/^[A-Z0-9_-]{3,50}$/.test(cleanCode)) {
      setValidationError('Mã voucher phải dài 3–50 ký tự, chỉ gồm chữ không dấu, số, dấu - hoặc _.')
      return
    }

    const numericValue = Number(discountValue)
    if (!Number.isInteger(numericValue) || numericValue <= 0) {
      setValidationError('Giá trị giảm phải là số nguyên dương.')
      return
    }
    if (discountType === 'PERCENTAGE' && (numericValue < 1 || numericValue > 100)) {
      setValidationError('Giảm giá theo phần trăm phải nằm trong khoảng 1% đến 100%.')
      return
    }

    const numericMinOrder = minOrderAmount.trim() === '' ? 0 : Number(minOrderAmount)
    if (!Number.isInteger(numericMinOrder) || numericMinOrder < 0) {
      setValidationError('Giá trị đơn hàng tối thiểu không được âm.')
      return
    }

    let numericMaxDiscount = null
    if (discountType === 'PERCENTAGE' && maxDiscountAmount.trim() !== '') {
      numericMaxDiscount = Number(maxDiscountAmount)
      if (!Number.isInteger(numericMaxDiscount) || numericMaxDiscount <= 0) {
        setValidationError('Mức giảm tối đa phải là số nguyên dương.')
        return
      }
    }

    let numericUsageLimit = null
    if (usageLimit.trim() !== '') {
      numericUsageLimit = Number(usageLimit)
      if (!Number.isInteger(numericUsageLimit) || numericUsageLimit <= 0) {
        setValidationError('Giới hạn lượt sử dụng phải lớn hơn 0.')
        return
      }
      if (isEditing && campaign?.usedCount != null && numericUsageLimit < campaign.usedCount) {
        setValidationError(`Giới hạn lượt sử dụng không thể nhỏ hơn số lượt đã dùng (${campaign.usedCount}).`)
        return
      }
    }

    if (!expiresAt) {
      setValidationError('Vui lòng chọn thời gian kết thúc chiến dịch.')
      return
    }

    const startDate = startsAt ? new Date(startsAt) : new Date()
    const endDate = new Date(expiresAt)
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setValidationError('Định dạng ngày giờ không hợp lệ.')
      return
    }
    if (startDate >= endDate) {
      setValidationError('Thời gian bắt đầu phải trước thời gian kết thúc.')
      return
    }

    onSubmit({
      campaignName: cleanName,
      code: cleanCode,
      description: description.trim() || null,
      discountType,
      discountValue: numericValue,
      minOrderAmount: numericMinOrder,
      maxDiscountAmount: numericMaxDiscount,
      startsAt: startDate.toISOString(),
      expiresAt: endDate.toISOString(),
      usageLimit: numericUsageLimit,
      applicableChannels,
      bannerUrl: bannerUrl.trim() || null,
      isFeaturedHero,
      displayOrder: Number(displayOrder) || 0
    })
  }

  const displayError = validationError || serverError

  return (
    <div
      className="overlay open admin-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Chỉnh sửa chiến dịch khuyến mãi' : 'Tạo chiến dịch khuyến mãi mới'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="modal promo-modal">
        <h3>{isEditing ? 'Cập nhật chiến dịch khuyến mãi' : 'Tạo chiến dịch khuyến mãi mới'}</h3>
        <p className="confirm-msg">
          {isEditing
            ? 'Cập nhật thông số ưu đãi, thời hạn và hạn mức sử dụng cho mã khuyến mãi.'
            : 'Thiết lập mã voucher áp dụng trên cổng đặt vé trực tuyến và quầy bắp nước.'}
        </p>

        {displayError && (
          <div className="admin-banner err" role="alert">
            {displayError}
          </div>
        )}

        <form className="promo-form" onSubmit={handleSubmit}>
          <div className="promo-form-grid">
            <label className="fld">
              <span>Tên chiến dịch *</span>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="VD: Ưu đãi Mùa Hè Rực Rỡ"
                maxLength={150}
                disabled={busy}
                required
              />
            </label>

            <label className="fld">
              <span>Mã Voucher *</span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: CINEMSUMMER20"
                maxLength={50}
                disabled={busy}
                required
              />
            </label>
          </div>

          <label className="fld">
            <span>Mô tả hiển thị</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Giảm 20% tối đa 50.000đ cho đơn từ 150.000đ"
              maxLength={255}
              disabled={busy}
            />
          </label>

          <div className="promo-form-grid">
            <div className="fld">
              <span>Loại giảm giá *</span>
              <CustomSelect
                value={discountType}
                onChange={setDiscountType}
                options={DISCOUNT_TYPE_OPTIONS}
                disabled={busy}
              />
            </div>

            <label className="fld">
              <span>{discountType === 'PERCENTAGE' ? 'Mức giảm (%) *' : 'Số tiền giảm (VNĐ) *'}</span>
              <input
                type="number"
                min={1}
                max={discountType === 'PERCENTAGE' ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                disabled={busy}
                required
              />
            </label>
          </div>

          <div className="promo-form-grid">
            <label className="fld">
              <span>Đơn tối thiểu (VNĐ)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                disabled={busy}
              />
            </label>

            {discountType === 'PERCENTAGE' ? (
              <label className="fld">
                <span>Giảm tối đa (VNĐ, bỏ trống = không giới hạn)</span>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={maxDiscountAmount}
                  onChange={(e) => setMaxDiscountAmount(e.target.value)}
                  placeholder="VD: 50000"
                  disabled={busy}
                />
              </label>
            ) : (
              <label className="fld">
                <span>Giới hạn lượt dùng (bỏ trống = không giới hạn)</span>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="VD: 500"
                  disabled={busy}
                />
              </label>
            )}
          </div>

          <div className="promo-form-grid">
            {discountType === 'PERCENTAGE' && (
              <label className="fld">
                <span>Giới hạn lượt dùng (bỏ trống = không giới hạn)</span>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="VD: 500"
                  disabled={busy}
                />
              </label>
            )}

            <div className="fld">
              <span>Kênh áp dụng</span>
              <CustomSelect
                value={applicableChannels}
                onChange={setApplicableChannels}
                options={APPLICABLE_CHANNELS_OPTIONS}
                disabled={busy}
              />
            </div>
          </div>

          <div className="promo-form-grid">
            <label className="fld">
              <span>Thời gian bắt đầu</span>
              <input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                disabled={busy}
              />
            </label>

            <label className="fld">
              <span>Thời gian kết thúc *</span>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                disabled={busy}
                required
              />
            </label>
          </div>

          <div className="promo-form-grid">
            <label className="fld">
              <span>Đường dẫn ảnh banner (16:9 hoặc tỷ lệ ngang)</span>
              <input
                type="url"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... hoặc link ảnh rạp"
                maxLength={500}
                disabled={busy}
              />
            </label>

            <label className="fld">
              <span>Thứ tự hiển thị ưu tiên</span>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                placeholder="0"
                disabled={busy}
              />
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 16px', padding: '10px 14px', background: 'rgba(229, 169, 60, 0.08)', borderRadius: 8, border: '1px solid rgba(229, 169, 60, 0.25)' }}>
            <input
              type="checkbox"
              id="heroShowcaseCheck"
              checked={isFeaturedHero}
              onChange={(e) => setIsFeaturedHero(e.target.checked)}
              disabled={busy}
              style={{ width: 16, height: 16, accentColor: 'var(--gold)', cursor: 'pointer' }}
            />
            <label htmlFor="heroShowcaseCheck" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', cursor: 'pointer', margin: 0 }}>
              Ghim ưu đãi này lên Hero Section (Thanh trình chiếu trang chủ)
            </label>
          </div>

          {bannerUrl && (
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 11, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Xem trước ảnh banner:</span>
              <img
                src={bannerUrl}
                alt="Banner preview"
                style={{ width: '100%', maxHeight: 140, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--line)' }}
                onError={(e) => {
                  e.target.style.display = 'none'
                }}
              />
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
              {busy ? 'Đang lưu...' : isEditing ? 'Cập nhật chiến dịch' : 'Kích hoạt chiến dịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

