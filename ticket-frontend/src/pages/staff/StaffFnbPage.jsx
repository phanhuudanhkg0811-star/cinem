import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Scanner } from '@yudiel/react-qr-scanner'
import { Camera, CameraOff, CheckCircle2, Home, Keyboard, LayoutDashboard, Popcorn, ScanLine } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { StaffNav } from '../../components/staff/StaffNav'
import { CustomSelect } from '../../components/common/CustomSelect'
import { FnbHandoverAction, FnbStatusBadge } from '../../components/staff/FnbHandoverStatus'
import { fnbErrorMessage, isFulfilled } from '../../utils/fnbHandover'
import { staffFnbService } from '../../services/staffFnbService'
import { playAdmitFeedback, playDenyFeedback } from '../../utils/scanFeedback'
import { formatShowtime } from '../../utils/staff'
import '../../styles/staff.css'

const PAGE_SIZE = 20
const CODE_PREFIXES = ['FNB-', 'TCK-', 'CNM-']

const MONEY = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
const SOURCE_LABELS = { BOOKING: 'Kèm vé', STANDALONE: 'Mua riêng' }
const HISTORY_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ giao' },
  { value: 'FULFILLED', label: 'Đã giao' },
  { value: 'CANCELLED', label: 'Đã hủy' }
]

function todayLocal() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function toLookupRequest(raw) {
  const value = raw.trim()
  const upper = value.toUpperCase()
  return CODE_PREFIXES.some((p) => upper.startsWith(p)) ? { code: upper } : { qrPayload: value }
}

function itemsSummary(items = []) {
  return items.map((i) => `${i.itemName} ×${i.quantity}`).join(', ') || '—'
}

function PickupCard({ order, onChange }) {
  return (
    <div className="checkin-result fnb-card">
      <div className="checkin-result-head">
        <Popcorn className="checkin-result-icon" aria-hidden="true" />
        <div>
          <p className="checkin-result-title mono">{order.receiptCode}</p>
          <p className="checkin-result-outcome">{SOURCE_LABELS[order.source] || order.source}</p>
        </div>
      </div>

      <dl className="checkin-ticket">
        <div>
          <dt>Khách hàng</dt>
          <dd>{order.customerName || 'Khách vãng lai'}</dd>
        </div>
        <div>
          <dt>Số điện thoại</dt>
          <dd>{order.customerPhone || '—'}</dd>
        </div>
        {order.orderCode && (
          <div>
            <dt>Mã đơn vé</dt>
            <dd className="mono">{order.orderCode}</dd>
          </div>
        )}
        {order.ticketCodes?.length > 0 && (
          <div>
            <dt>Mã vé</dt>
            <dd className="mono">{order.ticketCodes.join(', ')}</dd>
          </div>
        )}
        {order.movieTitle && (
          <div>
            <dt>Phim</dt>
            <dd>{order.movieTitle}</dd>
          </div>
        )}
        {order.showtimeStart && (
          <div>
            <dt>Suất chiếu</dt>
            <dd>
              {formatShowtime(order.showtimeStart)}
              {order.roomName ? ` · ${order.roomName}` : ''}
            </dd>
          </div>
        )}
        <div>
          <dt>Tổng tiền</dt>
          <dd>{MONEY.format(order.totalAmount ?? 0)}</dd>
        </div>
        <div>
          <dt>Thanh toán</dt>
          <dd>{order.paymentMethod || '—'}</dd>
        </div>
      </dl>

      <div className="checkin-fnb">
        <ul>
          {(order.items || []).map((line) => (
            <li key={line.itemName}>
              <span>{line.itemName}</span>
              <strong>× {line.quantity}</strong>
            </li>
          ))}
        </ul>
        <FnbHandoverAction order={order} onChange={(data) => data && onChange(data)} />
      </div>
    </div>
  )
}

function HandoverTab() {
  const [cameraOn, setCameraOn] = useState(true)
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [manualCode, setManualCode] = useState('')
  // Same de-duplication as the check-in station: a code still held in front of the camera
  // is ignored until staff press "next".
  const lastPayloadRef = useRef('')

  const lookup = useCallback(async (request) => {
    setBusy(true)
    setRequestError('')
    try {
      const data = await staffFnbService.lookup(request)
      setOrder(data)
      playAdmitFeedback()
    } catch (err) {
      setOrder(null)
      setRequestError(fnbErrorMessage(err))
      playDenyFeedback()
    } finally {
      setBusy(false)
    }
  }, [])

  const handleScan = useCallback(
    (codes) => {
      const payload = codes?.[0]?.rawValue?.trim()
      if (!payload || busy || payload === lastPayloadRef.current) return
      lastPayloadRef.current = payload
      lookup(toLookupRequest(payload))
    },
    [busy, lookup]
  )

  const handleManualSubmit = (e) => {
    e.preventDefault()
    const value = manualCode.trim()
    if (!value || busy) return
    lookup(toLookupRequest(value))
    setManualCode('')
  }

  const handleNext = () => {
    lastPayloadRef.current = ''
    setOrder(null)
    setRequestError('')
  }

  const handleChange = (data) => setOrder((prev) => (prev ? { ...prev, ...data } : data))

  const handleCameraError = (err) => {
    setCameraError(
      err?.message
        ? `Không mở được camera: ${err.message}`
        : 'Không mở được camera. Hãy cấp quyền camera hoặc dùng nhập mã.'
    )
  }

  const tone = order && order.fulfillmentStatus === 'FULFILLED' ? 'admit' : ''

  return (
    <main className="staff-main">
      <section className={`scan-panel ${tone}`} aria-label="Quét mã QR">
        <div className="scan-panel-head">
          <h2>
            <ScanLine aria-hidden="true" /> Camera
          </h2>
          <button
            type="button"
            className="staff-btn staff-btn-ghost"
            onClick={() => {
              setCameraError('')
              setCameraOn((on) => !on)
            }}
          >
            {cameraOn ? <CameraOff aria-hidden="true" /> : <Camera aria-hidden="true" />}
            {cameraOn ? 'Tắt camera' : 'Bật camera'}
          </button>
        </div>

        <div className="scan-viewport">
          {cameraOn ? (
            <Scanner
              onScan={handleScan}
              onError={handleCameraError}
              paused={busy}
              sound={false}
              formats={['qr_code']}
              constraints={{ facingMode: 'environment' }}
              components={{ finder: true, torch: true }}
            />
          ) : (
            <div className="scan-off">
              <CameraOff aria-hidden="true" />
              <p>Camera đang tắt</p>
            </div>
          )}
          {busy && <div className="scan-busy">Đang tra cứu đơn...</div>}
        </div>

        {cameraError && (
          <p className="staff-error" role="alert">
            {cameraError}
          </p>
        )}

        <form className="manual-form" onSubmit={handleManualSubmit}>
          <label htmlFor="fnb-code">
            <Keyboard aria-hidden="true" /> Nhập mã (FNB-, TCK- hoặc CNM-)
          </label>
          <div className="manual-row">
            <input
              id="fnb-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="FNB-XXXXXXXX"
              maxLength={64}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="staff-btn staff-btn-primary" disabled={busy || !manualCode.trim()}>
              Tra cứu
            </button>
          </div>
        </form>
      </section>

      <section className="result-panel" aria-label="Kết quả tra cứu">
        {requestError && (
          <p className="staff-error" role="alert">
            {requestError}
          </p>
        )}
        {order ? (
          <>
            <PickupCard order={order} onChange={handleChange} />
            <button type="button" className="staff-btn staff-btn-ghost" onClick={handleNext}>
              Quét đơn tiếp theo
            </button>
          </>
        ) : (
          <div className="checkin-result idle" aria-live="polite">
            <ScanLine className="checkin-result-icon" aria-hidden="true" />
            <p className="checkin-result-title">Sẵn sàng quét</p>
            <p className="checkin-muted">
              Quét QR vé hoặc biên nhận bắp nước, hoặc nhập mã bên dưới.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}

function HistoryTab() {
  const [status, setStatus] = useState('ALL')
  const [from, setFrom] = useState(todayLocal)
  const [to, setTo] = useState(todayLocal)
  const [keyword, setKeyword] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ loading: true, error: '', data: null })
  const [fulfillingCode, setFulfillingCode] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false
    staffFnbService
      .listOrders({ status, from, to, q, page, limit: PAGE_SIZE })
      .then((data) => {
        if (!cancelled) setState({ loading: false, error: '', data })
      })
      .catch((err) => {
        if (!cancelled) setState({ loading: false, error: fnbErrorMessage(err), data: null })
      })
    return () => {
      cancelled = true
    }
  }, [status, from, to, q, page])

  const filter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
    setState((s) => ({ ...s, loading: true }))
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setQ(keyword.trim())
    setPage(1)
    setState((s) => ({ ...s, loading: true }))
  }

  const goPage = (next) => {
    setPage(next)
    setState((s) => ({ ...s, loading: true }))
  }

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus)
    setPage(1)
    setActionError('')
    setState((s) => ({ ...s, loading: true }))
  }

  const handleQuickFulfill = async (order) => {
    if (!order?.receiptCode || order.fulfillmentStatus !== 'PENDING' || fulfillingCode) return
    setFulfillingCode(order.receiptCode)
    setActionError('')
    try {
      const updated = await staffFnbService.fulfill(order.receiptCode)
      playAdmitFeedback()
      setState((prev) => {
        if (!prev.data?.items) return prev
        const nextItems =
          status === 'PENDING'
            ? prev.data.items.filter((item) => item.receiptCode !== order.receiptCode)
            : prev.data.items.map((item) =>
                item.receiptCode === order.receiptCode ? { ...item, ...updated } : item
              )
        const nextTotal =
          status === 'PENDING' && typeof prev.data.totalItems === 'number'
            ? Math.max(0, prev.data.totalItems - 1)
            : prev.data.totalItems
        return {
          ...prev,
          data: { ...prev.data, items: nextItems, totalItems: nextTotal }
        }
      })
    } catch (err) {
      playDenyFeedback()
      setActionError(fnbErrorMessage(err))
    } finally {
      setFulfillingCode('')
    }
  }

  const { loading, error, data } = state
  const items = data?.items || []
  const totalPages = data?.totalPages || 1

  return (
    <main className="staff-main staff-main-wide">
      <section className="fnb-history" aria-label="Lịch sử giao món">
        <form className="fnb-filters" onSubmit={handleSearch}>
          <div className="fnb-filter-field fnb-filter-status">
            <span className="fnb-filter-label">Trạng thái</span>
            <CustomSelect
              value={status}
              onChange={handleStatusChange}
              options={HISTORY_STATUS_OPTIONS}
              placeholder="Trạng thái"
            />
          </div>
          <label>
            <span>Từ ngày</span>
            <input type="date" value={from} max={to || undefined} onChange={filter(setFrom)} />
          </label>
          <label>
            <span>Đến ngày</span>
            <input type="date" value={to} min={from || undefined} onChange={filter(setTo)} />
          </label>
          <label className="fnb-filter-q">
            <span>Từ khóa</span>
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Mã, tên, số điện thoại..."
              maxLength={100}
            />
          </label>
          <button type="submit" className="staff-btn staff-btn-primary">
            Tìm kiếm
          </button>
        </form>

        {(error || actionError) && (
          <p className="staff-error" role="alert">
            {error || actionError}
          </p>
        )}

        <div className="fnb-table-wrap" aria-busy={loading}>
          <table className="fnb-table">
            <thead>
              <tr>
                <th>Mã biên nhận</th>
                <th>Nguồn</th>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Món</th>
                <th>Trạng thái</th>
                <th>Tạo lúc</th>
                <th>Giao lúc</th>
                <th>Giao bởi</th>
                <th className="fnb-col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={10} className="fnb-table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && !error && items.length === 0 && (
                <tr>
                  <td colSpan={10} className="fnb-table-note">
                    Không có đơn bắp nước nào phù hợp.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((o) => {
                  const done = isFulfilled(o)
                  const isBusyRow = fulfillingCode === o.receiptCode
                  return (
                    <tr key={o.fnbOrderId ?? o.receiptCode}>
                      <td className="mono">{o.receiptCode}</td>
                      <td>{SOURCE_LABELS[o.source] || o.source}</td>
                      <td className="mono">{o.orderCode || '—'}</td>
                      <td>
                        {o.customerName || 'Khách vãng lai'}
                        {o.customerPhone && <small className="fnb-sub">{o.customerPhone}</small>}
                      </td>
                      <td>{itemsSummary(o.items)}</td>
                      <td>
                        <FnbStatusBadge
                          order={{ ...o, fulfilledAt: null, fulfilledByName: null }}
                        />
                      </td>
                      <td>{formatShowtime(o.createdAt)}</td>
                      <td>{formatShowtime(o.fulfilledAt)}</td>
                      <td>{o.fulfilledByName || '—'}</td>
                      <td className="fnb-col-actions">
                        {done ? (
                          <span className="fnb-done-note">
                            <CheckCircle2 aria-hidden="true" />
                            Hoàn tất
                          </span>
                        ) : o.fulfillmentStatus === 'PENDING' ? (
                          <button
                            type="button"
                            className="staff-btn staff-btn-primary fnb-row-confirm"
                            onClick={() => handleQuickFulfill(o)}
                            disabled={Boolean(fulfillingCode)}
                          >
                            <Popcorn aria-hidden="true" />
                            {isBusyRow ? 'Đang giao...' : 'Xác nhận giao'}
                          </button>
                        ) : '—'}
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        <div className="fnb-pager">
          <span className="checkin-muted">
            {data
              ? `${data.totalItems ?? items.length} đơn · Trang ${data.page ?? page}/${totalPages}`
              : ''}
          </span>
          <div>
            <button
              type="button"
              className="staff-btn staff-btn-ghost"
              disabled={loading || page <= 1}
              onClick={() => goPage(page - 1)}
            >
              Trước
            </button>
            <button
              type="button"
              className="staff-btn staff-btn-ghost"
              disabled={loading || page >= totalPages}
              onClick={() => goPage(page + 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export function StaffFnbPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('handover')

  return (
    <div className="staff-shell">
      <header className="staff-header">
        <div className="staff-brand">
          <span className="staff-logo-mark" aria-hidden="true" />
          <div>
            <p className="staff-eyebrow">Cinem · Nhân viên</p>
            <h1>Trạm giao bắp nước</h1>
          </div>
        </div>
        <div className="staff-header-meta">
          <span className="staff-user">{user?.fullName || user?.email}</span>
          <div className="staff-header-actions">
            {user?.role === 'ROLE_ADMIN' && (
              <Link to="/admin" className="staff-btn staff-btn-admin staff-nav-back">
                <LayoutDashboard aria-hidden="true" />
                Trang quản trị
              </Link>
            )}
            <Link to="/" className="staff-btn staff-btn-ghost staff-nav-back">
              <Home aria-hidden="true" />
              Trang chủ
            </Link>
          </div>
        </div>
        <StaffNav />
      </header>

      <div className="staff-tabs" role="tablist" aria-label="Chức năng giao bắp nước">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'handover'}
          className={tab === 'handover' ? 'active' : ''}
          onClick={() => setTab('handover')}
        >
          Giao bắp nước
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={tab === 'history' ? 'active' : ''}
          onClick={() => setTab('history')}
        >
          Lịch sử giao món
        </button>
      </div>

      {tab === 'handover' ? <HandoverTab /> : <HistoryTab />}
    </div>
  )
}
