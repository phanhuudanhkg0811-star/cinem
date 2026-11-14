import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { CustomSelect } from '../../components/common/CustomSelect'
import { EmptyState, ErrorState } from '../../components/common/StateViews'
import { PromotionCampaignModal } from '../../components/admin/PromotionCampaignModal'
import { DeactivatePromotionModal } from '../../components/admin/DeactivatePromotionModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import {
  activatePromotion,
  createPromotion,
  deactivatePromotion,
  listPromotions,
  updatePromotion
} from '../../services/promotionService'
import { formatPrice } from '../../utils/movie'
import '../../styles/admin.css'

const STATUS_LABELS = {
  ACTIVE: 'Đang chạy',
  SCHEDULED: 'Sắp diễn ra',
  EXHAUSTED: 'Hết lượt',
  EXPIRED: 'Hết hạn',
  DEACTIVATED: 'Đã tạm ngưng'
}

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'ACTIVE', label: 'Đang chạy' },
  { value: 'SCHEDULED', label: 'Sắp diễn ra' },
  { value: 'EXHAUSTED', label: 'Hết lượt' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'DEACTIVATED', label: 'Đã tạm ngưng' }
]

const CHANNEL_LABELS = {
  ALL: 'Tất cả kênh',
  WEB_BOOKING: 'Web Đặt Vé',
  CONCESSION_POS: 'Bắp Nước & POS'
}

const CHANNEL_OPTIONS = [
  { value: '', label: 'Mọi kênh áp dụng' },
  { value: 'WEB_BOOKING', label: 'Web Đặt Vé' },
  { value: 'CONCESSION_POS', label: 'Bắp Nước & POS' }
]

function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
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

export function AdminPromotionsPage() {
  const [toastMessage, showToast] = useToast()
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [deactivateTarget, setDeactivateTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [modalError, setModalError] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim())
    }, 280)
    return () => clearTimeout(timer)
  }, [searchText])

  const fetcher = useCallback(
    () => listPromotions({ status: statusFilter, search, channel: channelFilter }),
    [statusFilter, search, channelFilter]
  )
  const { data, error, loading, reload } = useQuery(fetcher)

  const campaigns = data?.campaigns ?? []

  const openCreate = () => {
    setEditingCampaign(null)
    setModalError('')
    setActionError('')
    setModalOpen(true)
  }

  const openEdit = (campaign) => {
    setEditingCampaign(campaign)
    setModalError('')
    setActionError('')
    setModalOpen(true)
  }

  const handleSaveCampaign = async (payload) => {
    setBusy(true)
    setModalError('')
    try {
      if (editingCampaign) {
        await updatePromotion(editingCampaign.id, payload)
        showToast('Cập nhật chiến dịch khuyến mãi thành công.')
      } else {
        await createPromotion(payload)
        showToast('Kích hoạt chiến dịch khuyến mãi thành công.')
      }
      setModalOpen(false)
      setEditingCampaign(null)
      reload()
    } catch (err) {
      setModalError(err.message || 'Không thể lưu chiến dịch khuyến mãi.')
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmDeactivate = async (reason) => {
    if (!deactivateTarget) return
    setBusy(true)
    setActionError('')
    try {
      await deactivatePromotion(deactivateTarget.id, reason)
      showToast(`Đã tạm ngưng mã ${deactivateTarget.code}.`)
      setDeactivateTarget(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể tạm ngưng chiến dịch.')
    } finally {
      setBusy(false)
    }
  }

  const handleReactivate = async (campaign) => {
    setBusy(true)
    setActionError('')
    try {
      await activatePromotion(campaign.id)
      showToast(`Đã kích hoạt lại mã ${campaign.code}.`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể kích hoạt lại chiến dịch.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Khuyến mãi &amp; Voucher</h1>
          <p className="admin-muted">
            Quản lý chiến dịch giảm giá, hạn mức sử dụng và kênh áp dụng cho đặt vé &amp; bắp nước (UC19).
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={openCreate}>
          + Tạo chiến dịch
        </button>
      </div>

      {data && (
        <div className="kpi-grid promo-kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Đang hoạt động</span>
            <strong className="kpi-value">{data.activeCount}</strong>
            <small className="admin-muted">Tổng {data.totalCampaigns} chiến dịch</small>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Sắp diễn ra</span>
            <strong className="kpi-value">{data.scheduledCount}</strong>
            <small className="admin-muted">Chờ tới ngày bắt đầu</small>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Hết lượt / Hết hạn</span>
            <strong className="kpi-value">{(data.exhaustedCount ?? 0) + (data.expiredCount ?? 0)}</strong>
            <small className="admin-muted">{data.deactivatedCount ?? 0} đã tạm ngưng</small>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Tổng lượt quy đổi</span>
            <strong className="kpi-value">{data.totalRedemptions ?? 0}</strong>
            <small className="admin-muted">Đã áp dụng thành công</small>
          </div>
        </div>
      )}

      <div className="admin-toolbar">
        <div className="filter-search">
          <Icon name="search" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Tìm theo mã voucher hoặc tên chiến dịch..."
            aria-label="Tìm chiến dịch khuyến mãi"
          />
        </div>
        <div style={{ width: 190, flexShrink: 0 }}>
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            placeholder="Lọc trạng thái"
          />
        </div>
        <div style={{ width: 210, flexShrink: 0 }}>
          <CustomSelect
            value={channelFilter}
            onChange={setChannelFilter}
            options={CHANNEL_OPTIONS}
            placeholder="Lọc kênh áp dụng"
          />
        </div>
      </div>

      {actionError && (
        <div className="admin-banner err" role="alert">
          {actionError}
        </div>
      )}

      {loading && <div className="admin-muted">Đang tải danh sách chiến dịch...</div>}
      {error && <ErrorState message={error.message} onRetry={reload} />}

      {!loading && !error && campaigns.length === 0 && (
        <EmptyState
          title="Chưa có chiến dịch phù hợp"
          description="Tạo chiến dịch khuyến mãi mới hoặc xóa bộ lọc tìm kiếm hiện tại."
        />
      )}

      {!loading && !error && campaigns.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Chiến dịch</th>
                <th>Mã Voucher</th>
                <th>Mức giảm &amp; Điều kiện</th>
                <th>Kênh</th>
                <th>Lượt sử dụng</th>
                <th>Thời gian hiệu lực</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const quotaPct = c.usageLimit
                  ? Math.min(100, Math.round(((c.usedCount ?? 0) / c.usageLimit) * 100))
                  : 0
                return (
                  <tr key={c.id}>
                    <td>
                      <div className="promo-name-cell">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <strong>{c.campaignName}</strong>
                          {c.isFeaturedHero && (
                            <span style={{ fontSize: 10, background: 'rgba(229, 169, 60, 0.2)', color: 'var(--gold)', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                              ★ Hero
                            </span>
                          )}
                        </div>
                        {c.description && <small className="admin-muted">{c.description}</small>}
                        {c.status === 'DEACTIVATED' && c.deactivationReason && (
                          <small className="promo-deactivate-note">
                            Lý do ngưng: {c.deactivationReason}
                          </small>
                        )}
                      </div>
                    </td>
                    <td>
                      <code className="promo-code-chip">{c.code}</code>
                    </td>
                    <td>
                      <div className="promo-rule-cell">
                        <strong>
                          {c.discountType === 'PERCENTAGE'
                            ? `Giảm ${c.discountValue}%`
                            : `Giảm ${formatPrice(c.discountValue)}`}
                        </strong>
                        <small className="admin-muted">
                          {c.discountType === 'PERCENTAGE' && c.maxDiscountAmount
                            ? `Tối đa ${formatPrice(c.maxDiscountAmount)} · `
                            : ''}
                          {c.minOrderAmount > 0
                            ? `Đơn từ ${formatPrice(c.minOrderAmount)}`
                            : 'Không yêu cầu tối thiểu'}
                        </small>
                      </div>
                    </td>
                    <td>
                      <span className="promo-channel-pill">
                        {CHANNEL_LABELS[c.applicableChannels] || c.applicableChannels}
                      </span>
                    </td>
                    <td>
                      <div className="promo-quota-cell">
                        <span>
                          <strong>{c.usedCount ?? 0}</strong> /{' '}
                          {c.usageLimit ? c.usageLimit : '∞'}
                        </span>
                        {c.usageLimit && (
                          <div className="promo-quota-bar" aria-hidden="true">
                            <span style={{ width: `${quotaPct}%` }} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="promo-date-cell">
                        <small>Từ: {formatDateTime(c.startsAt || c.createdAt)}</small>
                        <small>Đến: {formatDateTime(c.expiresAt)}</small>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge promo-status-${c.status}`}>
                        {STATUS_LABELS[c.status] || c.status}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEdit(c)}
                          disabled={busy}
                        >
                          Sửa
                        </button>
                        {c.status === 'DEACTIVATED' ? (
                          <button
                            type="button"
                            className="btn btn-gold btn-sm"
                            onClick={() => handleReactivate(c)}
                            disabled={busy}
                          >
                            Kích hoạt
                          </button>
                        ) : c.status === 'ACTIVE' || c.status === 'SCHEDULED' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeactivateTarget(c)}
                            disabled={busy}
                          >
                            Tạm ngưng
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <PromotionCampaignModal
          campaign={editingCampaign}
          busy={busy}
          serverError={modalError}
          onClose={() => {
            setModalOpen(false)
            setEditingCampaign(null)
          }}
          onSubmit={handleSaveCampaign}
        />
      )}

      {deactivateTarget && (
        <DeactivatePromotionModal
          campaign={deactivateTarget}
          busy={busy}
          onClose={() => setDeactivateTarget(null)}
          onConfirm={handleConfirmDeactivate}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}

