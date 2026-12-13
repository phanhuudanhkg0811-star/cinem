import { useCallback, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { CustomSelect } from '../../components/common/CustomSelect'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { PromotionCampaignModal } from '../../components/admin/PromotionCampaignModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { landingService } from '../../services/landingService'
import { listPromotions, updatePromotion } from '../../services/promotionService'
import { searchMovies } from '../../services/catalogService'
import '../../styles/admin.css'

const PROMO_STATUS_LABELS = {
  ACTIVE: 'Đang chạy',
  SCHEDULED: 'Sắp diễn ra',
  EXHAUSTED: 'Hết lượt',
  EXPIRED: 'Hết hạn',
  DEACTIVATED: 'Đã tạm ngưng'
}

export function AdminLandingPage() {
  const [activeTab, setActiveTab] = useState('hero') // 'hero' | 'offers'
  const [toastMessage, showToast] = useToast()

  // Queries using the custom useQuery hook (prevents cascading re-renders)
  const {
    data: slidesData,
    loading: slidesLoading,
    error: slidesError,
    reload: reloadSlides
  } = useQuery(useCallback(() => landingService.getAllHeroSlides(), []))

  const {
    data: promoData,
    loading: promotionsLoading,
    reload: reloadPromotions
  } = useQuery(useCallback(() => listPromotions({ status: 'ALL' }), []))

  const { data: movieData } = useQuery(useCallback(() => searchMovies({ limit: 100 }), []))

  // Local state for smooth reordering
  const [localSlides, setLocalSlides] = useState(null)
  const slides = localSlides ?? slidesData ?? []
  const availableCampaigns =
    promoData?.campaigns ??
    promoData?.data?.campaigns ??
    promoData?.data?.data?.campaigns ??
    (Array.isArray(promoData) ? promoData : [])
  const promotions = availableCampaigns
  const availableMovies =
    movieData?.items ??
    movieData?.data?.items ??
    movieData?.data?.data?.items ??
    (Array.isArray(movieData) ? movieData : [])

  // Modal and action states
  const [editingSlide, setEditingSlide] = useState(null) // null | 'new' | slide
  const [deletingSlide, setDeletingSlide] = useState(null)
  const [editingPromotion, setEditingPromotion] = useState(null)
  const [busy, setBusy] = useState(false)

  // Move slide up / down
  const handleMoveSlide = async (index, direction) => {
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= slides.length) return

    const newSlides = [...slides]
    const temp = newSlides[index]
    newSlides[index] = newSlides[targetIdx]
    newSlides[targetIdx] = temp

    const reordered = newSlides.map((s, idx) => ({ ...s, displayOrder: idx + 1 }))
    setLocalSlides(reordered)

    try {
      await landingService.reorderHeroSlides(
        reordered.map((s) => ({ id: s.id, displayOrder: s.displayOrder }))
      )
      showToast('Đã cập nhật thứ tự slide thành công.')
      reloadSlides()
      setLocalSlides(null)
    } catch (err) {
      showToast(err.message || 'Không thể lưu thứ tự slide.')
      setLocalSlides(null)
      reloadSlides()
    }
  }

  // Toggle active status
  const handleToggleSlide = async (slide) => {
    setBusy(true)
    try {
      await landingService.toggleHeroSlide(slide.id)
      showToast(`Đã ${slide.isActive ? 'ẩn' : 'hiển thị'} slide thành công.`)
      reloadSlides()
      setLocalSlides(null)
    } catch (err) {
      showToast(err.message || 'Không thể thay đổi trạng thái slide.')
    } finally {
      setBusy(false)
    }
  }

  // Delete slide
  const handleDeleteSlide = async () => {
    if (!deletingSlide) return
    setBusy(true)
    try {
      await landingService.deleteHeroSlide(deletingSlide.id)
      showToast('Đã xóa slide khỏi thanh trình chiếu.')
      setDeletingSlide(null)
      reloadSlides()
      setLocalSlides(null)
    } catch (err) {
      showToast(err.message || 'Không thể xóa slide.')
    } finally {
      setBusy(false)
    }
  }

  // Map couponId -> Hero slide (single source of truth from landing_hero_slides)
  const heroSlideByCouponId = slides.reduce((acc, s) => {
    if (s.slideType === 'PROMOTION' && s.couponId != null && !acc[s.couponId]) {
      acc[s.couponId] = s
    }
    return acc
  }, {})

  const handlePromoteOfferToHero = (promo) => {
    setEditingSlide({
      slideType: 'PROMOTION',
      couponId: promo.id,
      kind: 'Ưu đãi đặc biệt',
      displayOrder: slides.length + 1,
      isActive: true
    })
  }

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Quản trị Landing Page</h1>
          <p className="admin-muted">
            Cấu hình thanh trình chiếu nổi bật (Hero Slider) và quản lý danh mục ưu đãi hiển thị trên trang chủ.
          </p>
        </div>
        {activeTab === 'hero' && (
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => setEditingSlide('new')}
          >
            <Icon name="plus" />
            <span>Thêm Slide Hero mới</span>
          </button>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'hero' ? 'active' : ''}`}
          onClick={() => setActiveTab('hero')}
        >
          <Icon name="play" />
          <span>Hero Slider ({slides.length})</span>
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'offers' ? 'active' : ''}`}
          onClick={() => setActiveTab('offers')}
        >
          <Icon name="tag" />
          <span>Ưu đãi Trang chủ ({promotions.length})</span>
        </button>
      </div>

      {/* TAB 1: HERO SLIDER MANAGEMENT */}
      {activeTab === 'hero' && (
        <>
          {slidesLoading && !localSlides && (
            <div className="admin-loading" style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
              Đang tải danh sách Hero Slide...
            </div>
          )}

          {slidesError && !localSlides && (
            <div className="admin-banner err" role="alert">
              {slidesError.message || 'Không thể tải danh sách hero slide.'}
            </div>
          )}

          {!slidesLoading && slides.length === 0 && (
            <div className="admin-empty" style={{ padding: 40, textAlign: 'center', background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--line)' }}>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                Chưa có slide tùy chỉnh nào. Hệ thống đang hiển thị các slide mặc định.
              </p>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={() => setEditingSlide('new')}
                style={{ marginTop: 12 }}
              >
                <Icon name="plus" />
                <span>Tạo slide đầu tiên</span>
              </button>
            </div>
          )}

          {slides.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>Thứ tự</th>
                    <th style={{ width: 120 }}>Ảnh nền</th>
                    <th>Nhãn &amp; Tiêu đề slide</th>
                    <th style={{ width: 110 }}>Loại</th>
                    <th style={{ width: 120 }}>Trạng thái</th>
                    <th style={{ width: 120, textAlign: 'center' }}>Vị trí</th>
                    <th style={{ width: 130, textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {slides.map((s, idx) => {
                    const bgUrl =
                      s.slideType === 'MOVIE'
                        ? s.movieBackdrop || s.moviePoster
                        : s.slideType === 'PROMOTION'
                        ? s.couponBannerUrl
                        : s.customImageUrl
                    const title =
                      s.slideType === 'MOVIE'
                        ? s.movieTitle
                        : s.slideType === 'PROMOTION'
                        ? s.couponTitle
                        : s.customTitle

                    return (
                      <tr key={s.id} style={{ opacity: s.isActive ? 1 : 0.6 }}>
                        <td style={{ fontWeight: 700, color: 'var(--muted)' }}>#{idx + 1}</td>
                        <td>
                          <div
                            style={{
                              width: 100,
                              height: 56,
                              borderRadius: 6,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                              backgroundImage: bgUrl ? `url('${bgUrl}')` : 'none',
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              border: '1px solid var(--line)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 10,
                              color: 'var(--muted)'
                            }}
                          >
                            {!bgUrl && 'Không có ảnh'}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {s.kind && (
                              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase' }}>
                                {s.kind}
                              </span>
                            )}
                            <strong style={{ fontSize: 14 }}>{title || '(Chưa đặt tiêu đề)'}</strong>
                            {s.slideType === 'PROMOTION' && s.couponCode && (
                              <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                                Mã voucher: <code style={{ color: 'var(--gold)' }}>{s.couponCode}</code>
                              </span>
                            )}
                            {s.slideType === 'CUSTOM' && s.customSubtitle && (
                              <span style={{ fontSize: 11, color: 'var(--muted)' }}>{s.customSubtitle}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className="pill"
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              background:
                                s.slideType === 'MOVIE'
                                  ? 'rgba(56, 189, 248, 0.15)'
                                  : s.slideType === 'PROMOTION'
                                  ? 'rgba(229, 169, 60, 0.2)'
                                  : 'rgba(168, 85, 247, 0.15)',
                              color:
                                s.slideType === 'MOVIE'
                                  ? '#38bdf8'
                                  : s.slideType === 'PROMOTION'
                                  ? 'var(--gold)'
                                  : '#c084fc'
                            }}
                          >
                            {s.slideType === 'MOVIE' ? 'Phim' : s.slideType === 'PROMOTION' ? 'Ưu đãi' : 'Tùy chỉnh'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggleSlide(s)}
                            disabled={busy}
                            style={{
                              border: 'none',
                              background: s.isActive ? 'rgba(74, 222, 128, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                              color: s.isActive ? '#4ade80' : 'var(--muted)',
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {s.isActive ? 'Đang chiếu' : 'Đã ẩn'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              disabled={idx === 0 || busy}
                              onClick={() => handleMoveSlide(idx, -1)}
                              title="Di chuyển lên"
                              style={{ padding: '4px 6px' }}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              disabled={idx === slides.length - 1 || busy}
                              onClick={() => handleMoveSlide(idx, 1)}
                              title="Di chuyển xuống"
                              style={{ padding: '4px 6px' }}
                            >
                              ▼
                            </button>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => setEditingSlide(s)}
                              disabled={busy}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              style={{ color: 'var(--red, #ef4444)' }}
                              onClick={() => setDeletingSlide(s)}
                              disabled={busy}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* TAB 2: PROMOTIONS & OFFERS MANAGEMENT */}
      {activeTab === 'offers' && (
        <>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>
              Quản lý ảnh banner và thứ tự các chương trình ưu đãi hiển thị trên trang chủ. Để quảng bá ưu đãi lên thanh trình chiếu đầu trang, hãy đưa vào Hero Slider.
            </span>
          </div>

          {promotionsLoading && (
            <div className="admin-loading" style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
              Đang tải danh sách ưu đãi...
            </div>
          )}

          {!promotionsLoading && promotions.length === 0 && (
            <div className="admin-empty" style={{ padding: 40, textAlign: 'center' }}>
              Chưa có chiến dịch ưu đãi nào trong hệ thống.
            </div>
          )}

          {!promotionsLoading && promotions.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Banner</th>
                    <th>Chiến dịch &amp; Mã</th>
                    <th>Mức giảm</th>
                    <th>Thanh trình chiếu</th>
                    <th>Thứ tự</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {promotions.map((p) => {
                    const linkedSlide = heroSlideByCouponId[p.id]
                    return (
                    <tr key={p.id}>
                      <td>
                        <div
                          style={{
                            width: 80,
                            height: 45,
                            borderRadius: 6,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            backgroundImage: p.bannerUrl ? `url('${p.bannerUrl}')` : 'none',
                            backgroundColor: 'rgba(255,255,255,0.06)',
                            border: '1px solid var(--line)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 10,
                            color: 'var(--muted)'
                          }}
                        >
                          {!p.bannerUrl && 'Chưa có ảnh'}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong>{p.campaignName}</strong>
                          <span style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 700 }}>
                            Mã: {p.code}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>
                          {p.discountType === 'PERCENTAGE' ? `Giảm ${p.discountValue}%` : `Giảm ${p.discountValue?.toLocaleString('vi-VN')}đ`}
                        </span>
                      </td>
                      <td>
                        {linkedSlide ? (
                          <button
                            type="button"
                            onClick={() => setActiveTab('hero')}
                            title="Xem trong tab Hero Slider"
                            style={{
                              border: 'none',
                              background: linkedSlide.isActive ? 'rgba(74, 222, 128, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                              color: linkedSlide.isActive ? '#16a34a' : 'var(--muted)',
                              padding: '4px 10px',
                              borderRadius: 99,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {linkedSlide.isActive ? 'Đang trên Hero' : 'Đã ẩn trên Hero'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => handlePromoteOfferToHero(p)}
                            disabled={busy}
                            style={{ fontSize: 11, padding: '4px 10px' }}
                          >
                            + Đưa lên Hero
                          </button>
                        )}
                      </td>
                      <td>{p.displayOrder ?? 0}</td>
                      <td>
                        <span
                          className={`role-badge promo-status-${p.status}`}
                        >
                          {PROMO_STATUS_LABELS[p.status] || p.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => setEditingPromotion(p)}
                        >
                          Chỉnh sửa
                        </button>
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Hero Slide Form Modal */}
      {editingSlide && (
        <SlideFormModal
          slide={editingSlide === 'new' ? null : editingSlide}
          availableMovies={availableMovies}
          availableCampaigns={availableCampaigns}
          onClose={() => setEditingSlide(null)}
          onSuccess={() => {
            setEditingSlide(null)
            setLocalSlides(null)
            reloadSlides()
            showToast('Lưu slide hero thành công.')
          }}
        />
      )}

      {/* Promotion Edit Modal from Tab 2 */}
      {editingPromotion && (
        <PromotionCampaignModal
          campaign={editingPromotion}
          onClose={() => setEditingPromotion(null)}
          onSubmit={async (payload) => {
            try {
              await updatePromotion(editingPromotion.id, payload)
              setEditingPromotion(null)
              reloadPromotions()
              reloadSlides()
              setLocalSlides(null)
              showToast('Cập nhật ưu đãi thành công.')
            } catch (err) {
              showToast(err.message || 'Lỗi khi lưu ưu đãi.')
            }
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deletingSlide && (
        <ConfirmDialog
          title="Xóa Slide Hero"
          message={`Bạn có chắc muốn xóa slide "${deletingSlide.movieTitle || deletingSlide.couponTitle || deletingSlide.customTitle || 'này'}" khỏi thanh Hero Carousel?`}
          onClose={() => setDeletingSlide(null)}
          onConfirm={handleDeleteSlide}
          busy={busy}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}

const SLIDE_TYPE_OPTIONS = [
  { value: 'MOVIE', label: 'Phim trong rạp' },
  { value: 'PROMOTION', label: 'Chiến dịch khuyến mãi' },
  { value: 'CUSTOM', label: 'Banner tùy chỉnh' }
]

const MOVIE_STATUS_LABELS = {
  NOW_SHOWING: 'Đang chiếu',
  COMING_SOON: 'Sắp chiếu',
  ARCHIVED: 'Ngừng chiếu'
}

// Modal for Creating / Editing Hero Slide
function SlideFormModal({ slide, availableMovies, availableCampaigns, onClose, onSuccess }) {
  const isEditing = Boolean(slide?.id)
  const [slideType, setSlideType] = useState(slide?.slideType || 'MOVIE')
  const [kind, setKind] = useState(slide?.kind || 'Phim hot nhất tuần')
  const [movieId, setMovieId] = useState(slide?.movieId ? String(slide.movieId) : '')
  const [couponId, setCouponId] = useState(slide?.couponId ? String(slide.couponId) : '')
  const [customTitle, setCustomTitle] = useState(slide?.customTitle || '')
  const [customSubtitle, setCustomSubtitle] = useState(slide?.customSubtitle || '')
  const [customDescription, setCustomDescription] = useState(slide?.customDescription || '')
  const [customImageUrl, setCustomImageUrl] = useState(slide?.customImageUrl || '')
  const [customCtaLabel, setCustomCtaLabel] = useState(slide?.customCtaLabel || '')
  const [customCtaUrl, setCustomCtaUrl] = useState(slide?.customCtaUrl || '')
  const [displayOrder, setDisplayOrder] = useState(slide?.displayOrder != null ? String(slide.displayOrder) : '0')
  const [isActive, setIsActive] = useState(slide?.isActive ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const movieOptions = availableMovies.map((m) => ({
    value: String(m.id),
    label: m.title,
    sublabel: `${m.ageRating || 'P'} · ${m.durationMinutes || m.duration || '—'} phút${m.status ? ` · ${MOVIE_STATUS_LABELS[m.status] || m.status}` : ''}`
  }))

  const couponOptions = availableCampaigns.map((c) => ({
    value: String(c.id),
    label: `${c.campaignName} (${c.code})`,
    sublabel: `Mã: ${c.code} · Giảm ${c.discountValue}${c.discountType === 'PERCENTAGE' ? '%' : 'đ'}`
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)

    try {
      const payload = {
        kind: kind.trim() || null,
        slideType,
        movieId: slideType === 'MOVIE' && movieId ? Number(movieId) : null,
        couponId: slideType === 'PROMOTION' && couponId ? Number(couponId) : null,
        customTitle: slideType === 'CUSTOM' ? customTitle.trim() || null : null,
        customSubtitle: slideType === 'CUSTOM' ? customSubtitle.trim() || null : null,
        customDescription: slideType === 'CUSTOM' ? customDescription.trim() || null : null,
        customImageUrl: slideType === 'CUSTOM' ? customImageUrl.trim() || null : null,
        customCtaLabel: slideType === 'CUSTOM' ? customCtaLabel.trim() || null : null,
        customCtaUrl: slideType === 'CUSTOM' ? customCtaUrl.trim() || null : null,
        displayOrder: Number(displayOrder) || 0,
        isActive
      }

      if (slideType === 'MOVIE' && !payload.movieId) {
        setError('Vui lòng chọn phim hiển thị trên slide.')
        setBusy(false)
        return
      }
      if (slideType === 'PROMOTION' && !payload.couponId) {
        setError('Vui lòng chọn chương trình ưu đãi hiển thị trên slide.')
        setBusy(false)
        return
      }
      if (slideType === 'CUSTOM' && !payload.customTitle) {
        setError('Vui lòng nhập tiêu đề slide tùy chỉnh.')
        setBusy(false)
        return
      }

      if (isEditing) {
        await landingService.updateHeroSlide(slide.id, payload)
      } else {
        await landingService.createHeroSlide(payload)
      }

      onSuccess()
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Lỗi khi lưu slide hero.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="overlay open admin-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="modal promo-modal" style={{ maxWidth: 640 }}>
        <h3>{isEditing ? 'Chỉnh sửa Slide Hero' : 'Thêm Slide Hero mới'}</h3>
        <p className="confirm-msg">
          Slide này sẽ xuất hiện trên thanh trình chiếu lớn (Hero Carousel) tại trang chủ khách hàng.
        </p>

        {error && (
          <div className="admin-banner err" role="alert">
            {error}
          </div>
        )}

        <form className="promo-form" onSubmit={handleSubmit}>
          <div className="fld">
            <span>Loại nội dung Slide *</span>
            <CustomSelect
              value={slideType}
              onChange={(val) => {
                setSlideType(val)
                if (val === 'MOVIE') setKind('Phim hot nhất tuần')
                else if (val === 'PROMOTION') setKind('Ưu đãi đặc biệt')
                else setKind('Sự kiện rạp')
              }}
              options={SLIDE_TYPE_OPTIONS}
              disabled={busy}
            />
          </div>

          {/* Conditional Input based on slideType */}
          {slideType === 'MOVIE' && (
            <div className="fld">
              <span>Chọn Phim hiển thị *</span>
              <CustomSelect
                value={movieId}
                onChange={setMovieId}
                options={movieOptions}
                placeholder="-- Chọn phim trong danh mục --"
                disabled={busy}
              />
            </div>
          )}

          {slideType === 'PROMOTION' && (
            <div className="fld">
              <span>Chọn Chiến dịch Ưu đãi *</span>
              <CustomSelect
                value={couponId}
                onChange={setCouponId}
                options={couponOptions}
                placeholder="-- Chọn khuyến mãi trong danh mục --"
                disabled={busy}
              />
            </div>
          )}

          {slideType === 'CUSTOM' && (
            <>
              <div className="promo-form-grid">
                <label className="fld">
                  <span>Tiêu đề chính *</span>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="VD: Tuần Lễ Điện Ảnh IMAX"
                    disabled={busy}
                    required
                  />
                </label>
                <label className="fld">
                  <span>Phụ đề</span>
                  <input
                    type="text"
                    value={customSubtitle}
                    onChange={(e) => setCustomSubtitle(e.target.value)}
                    placeholder="VD: Trải nghiệm công nghệ Laser đỉnh cao"
                    disabled={busy}
                  />
                </label>
              </div>

              <label className="fld">
                <span>Mô tả chi tiết</span>
                <textarea
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Mô tả nội dung sự kiện hoặc ưu đãi..."
                  rows={2}
                  disabled={busy}
                />
              </label>

              <label className="fld">
                <span>Đường dẫn ảnh nền (1920x1080)</span>
                <input
                  type="url"
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="https://..."
                  disabled={busy}
                />
              </label>

              <div className="promo-form-grid">
                <label className="fld">
                  <span>Nhãn nút bấm (CTA Label)</span>
                  <input
                    type="text"
                    value={customCtaLabel}
                    onChange={(e) => setCustomCtaLabel(e.target.value)}
                    placeholder="VD: Khám phá ngay"
                    disabled={busy}
                  />
                </label>
                <label className="fld">
                  <span>Liên kết nút bấm (CTA URL)</span>
                  <input
                    type="text"
                    value={customCtaUrl}
                    onChange={(e) => setCustomCtaUrl(e.target.value)}
                    placeholder="VD: /movies hoặc #dat-ve"
                    disabled={busy}
                  />
                </label>
              </div>
            </>
          )}

          <div className="promo-form-grid">
            <label className="fld">
              <span>Nhãn nhỏ tiêu đề (Kind)</span>
              <input
                type="text"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                placeholder="VD: Phim hot nhất tuần, Ưu đãi Giáng sinh"
                disabled={busy}
              />
            </label>

            <label className="fld">
              <span>Thứ tự hiển thị</span>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                disabled={busy}
              />
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'rgba(229, 169, 60, 0.08)', borderRadius: 8, border: '1px solid rgba(229, 169, 60, 0.25)' }}>
            <input
              type="checkbox"
              id="slideActiveCheck"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={busy}
              style={{ width: 16, height: 16, accentColor: 'var(--gold)', cursor: 'pointer' }}
            />
            <label htmlFor="slideActiveCheck" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer', margin: 0 }}>
              Kích hoạt hiển thị ngay
            </label>
          </div>

          <div className="modal-actions" style={{ marginTop: 20 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
              {busy ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Thêm slide'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
