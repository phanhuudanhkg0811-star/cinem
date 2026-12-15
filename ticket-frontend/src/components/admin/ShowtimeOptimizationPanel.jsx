import { useEffect, useMemo, useRef, useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'
import {
  MAX_APPLY_ITEMS,
  applySchedule,
  getHeatmap,
  getModelInfo,
  getScheduleProposal
} from '../../services/showtimeOptimizationService'
import { formatPrice, formatReleaseDate } from '../../utils/movie'
import {
  getCurrentWeekStart,
  validateWeekStart
} from '../../utils/showtimeOptimizationValidation'
import './ShowtimeOptimizationPanel.css'

const PANEL_STORAGE_KEY = 'cinem.uc17.schedule-proposal'
const HEATMAP_SLOTS = ['10:00', '14:00', '18:30', '21:30']
const HEATMAP_WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function readStoredProposal() {
  if (typeof sessionStorage === 'undefined') return null
  try {
    const value = sessionStorage.getItem(PANEL_STORAGE_KEY)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function itemKey(item) {
  return `${item.showtimeId ?? 'new'}-${item.date}-${item.roomId}-${item.startTime}`
}

function displayTime(value) {
  return String(value || '').slice(0, 5)
}

function displayDate(isoDate) {
  return formatReleaseDate(isoDate)
}

function weekdayFor(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return HEATMAP_WEEKDAYS[weekday === 0 ? 6 : weekday - 1]
}

function formatOccupancy(value) {
  return `${(Number(value || 0) * 100).toFixed(1)}%`
}

function formatMae(value) {
  return value === null || value === undefined ? '—' : formatOccupancy(value)
}

function occupancyLevel(value) {
  if (value >= 0.75) return 'high'
  if (value >= 0.5) return 'medium'
  return 'low'
}

// contribution is an additive change to occupancy (0–1 scale), shown in percentage points.
function formatContribution(value) {
  const points = Number(value || 0) * 100
  return `${points >= 0 ? '+' : ''}${points.toFixed(1)} điểm %`
}

function errorMessage(error, action = 'tải dữ liệu') {
  if (error?.status === 503) {
    return 'Dịch vụ dự báo AI hiện không khả dụng. Hãy kiểm tra uc17-forecast rồi thử lại.'
  }
  if (error?.status === 409) {
    return `Không thể áp dụng vì bị trùng lịch: ${error.message}`
  }
  return error?.message || `Không thể ${action}. Vui lòng thử lại.`
}

function Heatmap({ heatmap }) {
  if (!heatmap?.cells?.length) return null

  const findCell = (dayOfWeek, slot) =>
    heatmap.cells.find((cell) => cell.dayOfWeek === dayOfWeek && cell.slot === slot)

  return (
    <section className="uc17-section" aria-labelledby="uc17-heatmap-title">
      <div className="uc17-section-heading">
        <div>
          <h2 id="uc17-heatmap-title">Heatmap lịch sử</h2>
          <p className="admin-muted">Tỷ lệ lấp đầy trung bình trong 28 ngày gần nhất.</p>
        </div>
        <span className="uc17-legend"><i className="low" /> thấp <i className="medium" /> vừa <i className="high" /> cao</span>
      </div>
      <div className="uc17-heatmap-wrap">
        <table className="uc17-heatmap">
          <thead>
            <tr>
              <th scope="col">Khung giờ</th>
              {HEATMAP_WEEKDAYS.map((day) => <th key={day} scope="col">{day}</th>)}
            </tr>
          </thead>
          <tbody>
            {HEATMAP_SLOTS.map((slot) => (
              <tr key={slot}>
                <th scope="row">{slot}</th>
                {HEATMAP_WEEKDAYS.map((day, index) => {
                  const cell = findCell(index + 1, slot)
                  return (
                    <td key={`${day}-${slot}`}>
                      {cell ? (
                        <span
                          className={`uc17-heat-cell ${occupancyLevel(cell.avgOccupancy)}`}
                          title={`${day} ${slot}: ${formatOccupancy(cell.avgOccupancy)}, ${cell.samples} mẫu`}
                        >
                          {formatOccupancy(cell.avgOccupancy)}
                        </span>
                      ) : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function ProposalItem({ item, selected, onToggle }) {
  const locked = Boolean(item.locked)
  const occupancy = Number(item.predictedOccupancy || 0)

  return (
    <article className={`uc17-item ${locked ? 'locked' : ''}`}>
      <div className="uc17-item-topline">
        {locked ? (
          <span className="uc17-locked-badge">Đã có lịch</span>
        ) : (
          <label className="uc17-checkbox">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggle(item)}
              aria-label={`Chọn ${item.movieTitle} ${displayDate(item.date)} ${displayTime(item.startTime)}`}
            />
            <span>Chọn</span>
          </label>
        )}
        <span className={`uc17-occupancy ${occupancyLevel(occupancy)}`}>
          {formatOccupancy(occupancy)}
        </span>
      </div>
      <strong className="uc17-item-title">{item.movieTitle}</strong>
      <span className="uc17-item-time">{displayTime(item.startTime)} · {item.format}</span>
      <div className="uc17-item-meta">
        <span>{formatPrice(item.basePrice)}</span>
        <span>{Number(item.expectedRevenue || 0).toLocaleString('vi-VN')}đ</span>
      </div>
      {item.topFactors?.length > 0 ? (
        <details className="uc17-factors">
          <summary>Yếu tố dự báo</summary>
          <ul>
            {item.topFactors.map((factor) => (
              <li key={factor.label}>
                <span>{factor.label}</span>
                <span className={Number(factor.contribution) >= 0 ? 'positive' : 'negative'}>
                  {formatContribution(factor.contribution)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <span className="uc17-factor-hint">Chưa có yếu tố giải thích.</span>
      )}
    </article>
  )
}

export function ShowtimeOptimizationPanel({ onApplied }) {
  const initialWeekStart = getCurrentWeekStart()
  const storedProposal = readStoredProposal()
  const restoredProposal = storedProposal?.weekStart >= initialWeekStart ? storedProposal : null
  const [weekStart, setWeekStart] = useState(restoredProposal?.weekStart || initialWeekStart)
  const [proposal, setProposal] = useState(restoredProposal)
  const [selectedKeys, setSelectedKeys] = useState(
    new Set((restoredProposal?.items || []).filter((item) => !item.locked).map(itemKey))
  )
  const [modelInfo, setModelInfo] = useState(null)
  const [heatmap, setHeatmap] = useState(null)
  const [modelError, setModelError] = useState(null)
  const [heatmapError, setHeatmapError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [confirming, setConfirming] = useState(false)
  const weekStartRef = useRef(initialWeekStart)
  const proposalRequestRef = useRef(0)

  useEffect(() => {
    let active = true
    getModelInfo().then(
      (data) => {
        if (active) setModelInfo(data)
      },
      (requestError) => {
        if (active) setModelError(requestError)
      }
    )
    getHeatmap(28).then(
      (data) => {
        if (active) setHeatmap(data)
      },
      (requestError) => {
        if (active) setHeatmapError(requestError)
      }
    )
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (typeof sessionStorage === 'undefined') return
    try {
      if (proposal) sessionStorage.setItem(PANEL_STORAGE_KEY, JSON.stringify(proposal))
      else sessionStorage.removeItem(PANEL_STORAGE_KEY)
    } catch {
      // Proposal persistence is best effort; the API remains the source of truth.
    }
  }, [proposal])

  const items = useMemo(() => (Array.isArray(proposal?.items) ? proposal.items : []), [proposal])
  const dates = useMemo(() => [...new Set(items.map((item) => item.date))].sort(), [items])
  const rooms = useMemo(() => {
    const roomMap = new Map()
    items.forEach((item) => {
      if (!roomMap.has(item.roomId)) roomMap.set(item.roomId, { id: item.roomId, name: item.roomName })
    })
    return [...roomMap.values()].sort((a, b) => Number(a.id) - Number(b.id))
  }, [items])
  const selectedItems = items.filter((item) => !item.locked && selectedKeys.has(itemKey(item)))
  const overApplyLimit = selectedItems.length > MAX_APPLY_ITEMS

  const beginProposalRequest = () => {
    proposalRequestRef.current += 1
    return proposalRequestRef.current
  }

  const isCurrentProposalRequest = (requestId, targetWeek) =>
    requestId === proposalRequestRef.current && weekStartRef.current === targetWeek

  const loadProposal = async (targetWeek, requestId) => {
    const data = await getScheduleProposal(targetWeek)
    if (!isCurrentProposalRequest(requestId, targetWeek)) return false
    if (data?.weekStart !== targetWeek) {
      throw new Error('Đề xuất trả về không đúng tuần đã chọn. Vui lòng thử lại.')
    }
    const nextItems = Array.isArray(data?.items) ? data.items : []
    setProposal(data)
    setSelectedKeys(new Set(nextItems.filter((item) => !item.locked).map(itemKey)))
    return true
  }

  const handlePropose = async () => {
    const validationError = validateWeekStart(weekStart, initialWeekStart)
    if (validationError) {
      setError(validationError)
      return
    }
    const targetWeek = weekStart
    const requestId = beginProposalRequest()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await loadProposal(targetWeek, requestId)
    } catch (requestError) {
      if (isCurrentProposalRequest(requestId, targetWeek)) {
        setProposal(null)
        setSelectedKeys(new Set())
        setError(errorMessage(requestError, 'tạo đề xuất'))
      }
    } finally {
      if (isCurrentProposalRequest(requestId, targetWeek)) setLoading(false)
    }
  }

  const changeWeek = (value) => {
    if (value === weekStartRef.current) return
    weekStartRef.current = value
    proposalRequestRef.current += 1
    setWeekStart(value)
    // A proposal belongs to one week: drop it and invalidate any in-flight response.
    setProposal(null)
    setSelectedKeys(new Set())
    setLoading(false)
    setError('')
    setSuccess('')
    setConfirming(false)
  }

  const toggleItem = (item) => {
    setSelectedKeys((previous) => {
      const next = new Set(previous)
      const key = itemKey(item)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
    setSuccess('')
  }

  const handleApply = async () => {
    const targetWeek = proposal.weekStart
    const selectedItemsSnapshot = [...selectedItems]
    const appliedCount = selectedItemsSnapshot.length
    const requestId = beginProposalRequest()
    setConfirming(false)
    setApplying(true)
    setError('')
    setSuccess('')
    try {
      await applySchedule(selectedItemsSnapshot)
      onApplied?.(selectedItemsSnapshot)
    } catch (requestError) {
      setError(errorMessage(requestError, 'áp dụng đề xuất'))
      setApplying(false)
      return
    }
    // Re-propose so the showtimes just created come back as locked and cannot be sent again.
    try {
      const reloaded = await loadProposal(targetWeek, requestId)
      if (reloaded) setSuccess(`Đã áp dụng ${appliedCount} suất chiếu. Các suất này đã được lưu qua UC14.`)
    } catch {
      if (isCurrentProposalRequest(requestId, targetWeek)) {
        setProposal(null)
        setSelectedKeys(new Set())
        setSuccess(`Đã áp dụng ${appliedCount} suất chiếu. Bấm “Tạo đề xuất” để xem lịch mới nhất.`)
      }
    } finally {
      if (isCurrentProposalRequest(requestId, targetWeek)) setApplying(false)
    }
  }

  return (
    <div className="uc17-panel">
      <div className="uc17-intro">
        <div>
          <h2>Gợi ý lịch chiếu bằng AI</h2>
          <p className="admin-muted">Chọn tuần bắt đầu vào thứ Hai để xem các suất được tối ưu theo nhu cầu dự báo.</p>
        </div>
        {modelInfo?.ready === false && <span className="uc17-model-badge warning">Model chưa sẵn sàng</span>}
        {modelInfo?.ready && <span className="uc17-model-badge">Model {modelInfo.version || proposal?.modelVersion}</span>}
      </div>

      <div className="uc17-toolbar">
        <label className="uc17-week-picker">
          <span>Tuần bắt đầu (thứ Hai)</span>
          <input
            type="date"
            value={weekStart}
            min={initialWeekStart}
            disabled={applying}
            onChange={(event) => changeWeek(event.target.value)}
          />
        </label>
        <button type="button" className="btn btn-gold" onClick={handlePropose} disabled={loading || applying || !weekStart}>
          {loading ? 'Đang phân tích...' : 'Tạo đề xuất'}
        </button>
      </div>

      {modelError && <p className="uc17-inline-note">Không đọc được thông tin model: {errorMessage(modelError, 'đọc model')}</p>}
      {heatmapError && <p className="uc17-inline-note">Heatmap tạm thời không khả dụng: {errorMessage(heatmapError, 'tải heatmap')}</p>}
      {error && <div className="uc17-banner err" role="alert">{error}</div>}
      {success && <div className="uc17-banner success" role="status">{success}</div>}

      {proposal && (
        <>
          <div className="uc17-summary-grid">
            <article className="uc17-summary-card">
              <span>Doanh thu kỳ vọng</span>
              <strong>{Number(proposal.totalExpectedRevenue || 0).toLocaleString('vi-VN')}đ</strong>
              <small>Chỉ tính suất mới</small>
            </article>
            <article className="uc17-summary-card">
              <span>Uplift so với baseline</span>
              <strong className={proposal.upliftPercent >= 0 ? 'positive' : 'negative'}>{proposal.upliftPercent ?? 0}%</strong>
              <small>Baseline: {Number(proposal.baselineExpectedRevenue || 0).toLocaleString('vi-VN')}đ</small>
            </article>
            <article className="uc17-summary-card">
              <span>MAE kiểm thử</span>
              <strong>{formatMae(modelInfo?.maeTest)}</strong>
              <small>Baseline MAE: {formatMae(modelInfo?.maeBaseline)}</small>
            </article>
            <article className="uc17-summary-card">
              <span>Phiên bản model</span>
              <strong>{proposal.modelVersion || modelInfo?.version || '—'}</strong>
              <small>{modelInfo?.trainedAt ? `Huấn luyện ${formatReleaseDate(modelInfo.trainedAt)}` : 'Thông tin từ proposal'}</small>
            </article>
          </div>

          {proposal.warnings?.length > 0 && (
            <div className="uc17-warning-box" role="note">
              <strong>Lưu ý trước khi áp dụng</strong>
              <ul>
                {proposal.warnings.map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
            </div>
          )}

          {proposal.explanation && (
            <section className="uc17-explanation" aria-labelledby="uc17-explanation-title">
              <strong id="uc17-explanation-title">Giải thích của AI</strong>
              <p>{proposal.explanation}</p>
            </section>
          )}

          <div className="uc17-apply-bar">
            <span>
              Đã chọn <strong>{selectedItems.length}</strong>/{items.filter((item) => !item.locked).length} suất mới
              {overApplyLimit && <em className="uc17-limit-note"> · mỗi lần áp dụng tối đa {MAX_APPLY_ITEMS} suất</em>}
            </span>
            <button
              type="button"
              className="btn btn-gold"
              disabled={applying || loading || selectedItems.length === 0 || overApplyLimit}
              onClick={() => setConfirming(true)}
            >
              {applying ? 'Đang áp dụng...' : 'Áp dụng đề xuất'}
            </button>
          </div>

          <section className="uc17-section" aria-labelledby="uc17-grid-title">
            <div className="uc17-section-heading">
              <div>
                <h2 id="uc17-grid-title">Lịch đề xuất</h2>
                <p className="admin-muted">Màu phần trăm thể hiện mức lấp đầy dự báo. Suất đã có được khóa và không gửi lại khi áp dụng.</p>
              </div>
            </div>
            <div className="uc17-day-grid">
              {dates.map((date) => (
                <section className="uc17-day" key={date}>
                  <header className="uc17-day-heading">
                    <strong>{weekdayFor(date)}</strong>
                    <span>{displayDate(date)}</span>
                  </header>
                  <div className="uc17-room-grid">
                    {rooms.map((room) => {
                      const roomItems = items.filter((item) => item.date === date && item.roomId === room.id)
                      return (
                        <div className="uc17-room-column" key={`${date}-${room.id}`}>
                          <h3>{room.name}</h3>
                          {roomItems.length === 0 && <span className="uc17-empty-cell">Không có suất</span>}
                          {roomItems.map((item) => (
                            <ProposalItem
                              key={itemKey(item)}
                              item={item}
                              selected={selectedKeys.has(itemKey(item))}
                              onToggle={toggleItem}
                            />
                          ))}
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          </section>
        </>
      )}

      {!proposal && !loading && <p className="uc17-empty-panel">Chọn tuần rồi bấm “Tạo đề xuất” để bắt đầu.</p>}
      {loading && <p className="uc17-empty-panel" aria-live="polite">Đang lấy dữ liệu lịch sử và tối ưu các vị trí chiếu...</p>}

      <Heatmap heatmap={heatmap} />

      {confirming && (
        <ConfirmDialog
          title="Áp dụng đề xuất AI"
          message={`Bạn sắp tạo ${selectedItems.length} suất chiếu cho tuần bắt đầu ${displayDate(proposal?.weekStart)}. Các suất đã có không bị thay đổi. Tiếp tục?`}
          confirmLabel="Áp dụng lịch"
          busy={applying}
          onCancel={() => setConfirming(false)}
          onConfirm={handleApply}
        />
      )}
    </div>
  )
}
