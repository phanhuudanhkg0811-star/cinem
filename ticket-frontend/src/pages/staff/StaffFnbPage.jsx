import { useCallback, useEffect, useRef, useState } from 'react'
import readerUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { Scanner, prepareZXingModule } from '@yudiel/react-qr-scanner'
import {
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  CircleX,
  Clock,
  Keyboard,
  Popcorn,
  ScanLine,
  ScanQrCode
} from 'lucide-react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { CustomSelect } from '../../components/common/CustomSelect'
import { FnbHandoverAction, FnbStatusBadge } from '../../components/staff/FnbHandoverStatus'
import { fnbErrorMessage, isCancelled, isFulfilled } from '../../utils/fnbHandover'
import { staffFnbService } from '../../services/staffFnbService'
import { playAdmitFeedback, playDenyFeedback } from '../../utils/scanFeedback'
import { formatClock, formatShowtime } from '../../utils/staff'
import '../../styles/gate.css'
import '../../styles/staff.css'

// Resolve the decoder locally so concession counter staff do not depend on a public CDN.
prepareZXingModule({
  overrides: { locateFile: (file, prefix) => (file.endsWith('.wasm') ? readerUrl : prefix + file) }
})

const PAGE_SIZE = 20
const HISTORY_SIZE = 10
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

function totalItemCount(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
}

function PickupStub({ order, onChange, onNext }) {
  const done = isFulfilled(order)
  const cancelled = isCancelled(order)
  const decisionClass = done ? 'allow' : cancelled ? 'deny' : 'warn'
  const DecisionIcon = done ? CircleCheck : cancelled ? CircleX : Popcorn
  const decisionTitle = done
    ? 'Đã giao bắp nước'
    : cancelled
      ? 'Đơn đã hủy'
      : 'Chờ giao bắp nước'
  const totalQty = totalItemCount(order.items)

  return (
    <section className="gate-stub studio-panel">
      <div className={`gate-decision ${decisionClass}`} role="alert">
        <DecisionIcon size={40} />
        <div>
          <h2>{decisionTitle}</h2>
          <p>
            {[
              order.receiptCode,
              SOURCE_LABELS[order.source] || order.source,
              done && order.fulfilledAt ? `Giao lúc ${formatClock(order.fulfilledAt)}` : null
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {done && order.fulfilledAt && (
            <p>
              Đã giao lúc {formatShowtime(order.fulfilledAt)}
              {order.fulfilledByName ? ` bởi ${order.fulfilledByName}` : ''}
            </p>
          )}
        </div>
      </div>

      <div className="stub-info">
        <div className="stub-facts fnb-stub-facts">
          <div>
            <small>Nguồn đơn</small>
            <b>{SOURCE_LABELS[order.source] || order.source || '—'}</b>
          </div>
          <div>
            <small>Số lượng</small>
            <b>{totalQty} món</b>
          </div>
          <div>
            <small>Tổng tiền</small>
            <b>{MONEY.format(order.totalAmount ?? 0)}</b>
          </div>
        </div>

        <div className="gate-meta">
          <span>Khách hàng</span>
          <b>{order.customerName || 'Khách vãng lai'}</b>
        </div>
        <div className="gate-meta">
          <span>Số điện thoại</span>
          <b>{order.customerPhone || '—'}</b>
        </div>
        <div className="gate-meta">
          <span>Mã biên nhận</span>
          <b className="mono">{order.receiptCode}</b>
        </div>
        {order.orderCode && (
          <div className="gate-meta">
            <span>Mã đơn vé</span>
            <b className="mono">{order.orderCode}</b>
          </div>
        )}
        {order.ticketCodes?.length > 0 && (
          <div className="gate-meta">
            <span>Mã vé</span>
            <b className="mono">{order.ticketCodes.join(', ')}</b>
          </div>
        )}
        {order.movieTitle && (
          <div className="gate-meta">
            <span>Phim</span>
            <b>{order.movieTitle}</b>
          </div>
        )}
        {order.showtimeStart && (
          <div className="gate-meta">
            <span>Suất chiếu</span>
            <b>
              {formatShowtime(order.showtimeStart)}
              {order.roomName ? ` · ${order.roomName}` : ''}
            </b>
          </div>
        )}
        <div className="gate-meta">
          <span>Thanh toán</span>
          <b>{order.paymentMethod || '—'}</b>
        </div>
      </div>

      <div className="checkin-fnb fnb-stub-fnb">
        <p className="checkin-fnb-title">
          <Popcorn aria-hidden="true" /> Danh sách món cần giao
          <span className="mono fnb-code">{order.receiptCode}</span>
        </p>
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

      <div className="tear" />
      <div className="stub-action">
        <button className="btn btn-gold" type="button" onClick={onNext} autoFocus={done || cancelled}>
          <ScanLine size={19} />
          Quét đơn tiếp theo
        </button>
      </div>
    </section>
  )
}

function RecentLookups({ history }) {
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(false)

  const rows = history.filter((entry) => {
    if (filter === 'all') return true
    if (filter === 'done') return entry.order && isFulfilled(entry.order)
    if (filter === 'pending') return entry.order?.fulfillmentStatus === 'PENDING'
    if (filter === 'cancelled') return entry.order && isCancelled(entry.order)
    return true
  })

  return (
    <section className="gate-log studio-panel">
      <header>
        <h2>Đơn tra cứu gần đây</h2>
        <label className="gate-filter">
          <select aria-label="Lọc đơn tra cứu" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả</option>
            <option value="pending">Chờ giao</option>
            <option value="done">Đã giao</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </header>
      <div className="gate-entries">
        {!rows.length && (
          <p className="table-note">
            {history.length ? 'Không có đơn tra cứu phù hợp.' : 'Chưa có đơn tra cứu trong phiên này.'}
          </p>
        )}
        {rows.slice(0, expanded ? HISTORY_SIZE : 5).map(({ id, order, at }) => {
          const done = isFulfilled(order)
          const cancelled = isCancelled(order)
          return (
            <details key={id}>
              <summary className="read-log">
                <span className="fnb-entry-badge" aria-hidden="true">
                  <Popcorn size={19} />
                </span>
                <span className="gate-what">
                  <strong className="mono">{order.receiptCode}</strong>
                  <small>{itemsSummary(order.items)}</small>
                </span>
                <span className="gate-when">
                  <b className={done ? 'green' : cancelled ? 'red' : 'amber'}>
                    {done ? (
                      <CircleCheck size={15} />
                    ) : cancelled ? (
                      <CircleX size={15} />
                    ) : (
                      <Clock size={15} />
                    )}
                    {done ? 'Đã giao' : cancelled ? 'Đã hủy' : 'Chờ giao'}
                  </b>
                  <small>{formatClock(at)}</small>
                </span>
              </summary>
              <p>
                {order.customerName || 'Khách vãng lai'} · {SOURCE_LABELS[order.source] || order.source} ·{' '}
                {MONEY.format(order.totalAmount ?? 0)}
              </p>
            </details>
          )
        })}
      </div>
      {rows.length > 5 && (
        <button className="btn gate-more" type="button" onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp /> : <ChevronDown />}
          {expanded ? 'Thu gọn' : `Xem tất cả (${rows.length})`}
        </button>
      )}
    </section>
  )
}

function HandoverTab() {
  const inFlight = useRef(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [history, setHistory] = useState([])
  // Only accept another QR after staff acknowledge the current order.
  const lastPayloadRef = useRef('')
  const manualInputRef = useRef(null)
  const refocusManual = useRef(false)

  useEffect(() => {
    if (order || busy || !refocusManual.current) return
    refocusManual.current = false
    manualInputRef.current?.focus()
  }, [order, busy])

  const lookup = useCallback(async (request) => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setRequestError('')
    try {
      const data = await staffFnbService.lookup(request)
      setOrder(data)
      if (document.scrollingElement?.scrollTop) window.scrollTo(0, 0)
      setHistory((prev) =>
        [
          {
            id: `${Date.now()}-${prev.length}`,
            at: new Date().toISOString(),
            order: data
          },
          ...prev.filter((item) => item.order?.receiptCode !== data.receiptCode)
        ].slice(0, HISTORY_SIZE)
      )
      playAdmitFeedback()
    } catch (err) {
      lastPayloadRef.current = ''
      setCameraOn(false)
      setOrder(null)
      setRequestError(fnbErrorMessage(err))
      playDenyFeedback()
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }, [])

  const handleScan = useCallback(
    (codes) => {
      const payload = codes?.[0]?.rawValue?.trim()
      if (!payload || order || busy || payload === lastPayloadRef.current) return
      lastPayloadRef.current = payload
      lookup(toLookupRequest(payload))
    },
    [busy, order, lookup]
  )

  const handleManualSubmit = (e) => {
    e.preventDefault()
    const value = manualCode.trim()
    if (!value || busy) return
    refocusManual.current = true
    lookup(toLookupRequest(value))
    setManualCode('')
  }

  const handleNext = useCallback(() => {
    lastPayloadRef.current = ''
    refocusManual.current = !cameraOn
    setOrder(null)
    setRequestError('')
    setCameraError('')
  }, [cameraOn])

  const handleChange = useCallback((data) => {
    setOrder((prev) => (prev ? { ...prev, ...data } : data))
    setHistory((prev) =>
      prev.map((entry) =>
        entry.order?.receiptCode === data.receiptCode
          ? { ...entry, order: { ...entry.order, ...data } }
          : entry
      )
    )
  }, [])

  const handleCameraError = (err) => {
    setCameraOn(false)
    setCameraError(
      err?.message
        ? `Không mở được camera: ${err.message}`
        : 'Không mở được camera. Hãy cấp quyền camera hoặc dùng nhập mã biên nhận.'
    )
  }

  const toggleCamera = () => {
    setCameraError('')
    setCameraOn((on) => !on)
  }

  return (
    <div className="gate-layout">
      {order ? (
        <PickupStub key={order.receiptCode} order={order} onChange={handleChange} onNext={handleNext} />
      ) : (
        <section className="gate-reader studio-panel" aria-label="Quét mã QR bắp nước">
          <div className="gate-view">
            {cameraOn && (
              <div className="live-feed">
                <Scanner
                  onScan={handleScan}
                  onError={handleCameraError}
                  paused={busy}
                  sound={false}
                  formats={['qr_code']}
                  constraints={{ facingMode: 'environment' }}
                  components={{ finder: false, torch: true }}
                />
              </div>
            )}
            <div className="gate-mode">
              <Camera size={15} />
              {busy ? 'Đang tra cứu đơn…' : cameraOn ? 'Đang quét' : 'Sẵn sàng quét'}
            </div>
            <div className="qr-target" aria-hidden="true">
              {!cameraOn && (
                <div className="paper-ticket">
                  <b>Cinem</b>
                  <ScanQrCode size={66} strokeWidth={1.65} />
                </div>
              )}
              <svg className="brackets" viewBox="0 0 200 200">
                <path d="M30 3H14Q3 3 3 14V30M170 3H186Q197 3 197 14V30M197 170V186Q197 197 186 197H170M3 170V186Q3 197 14 197H30" />
              </svg>
              <div className="scan-ray" />
            </div>
            <button
              type="button"
              className="btn btn-gold gate-cta"
              disabled={busy}
              onClick={toggleCamera}
            >
              {cameraOn ? (
                <>
                  <CameraOff />
                  Tắt camera
                </>
              ) : (
                <>
                  <ScanLine />
                  Bật camera
                </>
              )}
            </button>
          </div>

          {cameraError && (
            <p className="staff-error" role="alert">
              {cameraError}
            </p>
          )}
          {requestError && (
            <p className="staff-error" role="alert">
              {requestError}
            </p>
          )}

          <form className="scan-form" onSubmit={handleManualSubmit}>
            <label htmlFor="fnb-code">
              <Keyboard size={19} />
              Nhập mã (FNB-, TCK- hoặc CNM-)
            </label>
            <div className="gate-entry">
              <input
                id="fnb-code"
                ref={manualInputRef}
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                placeholder="FNB-XXXXXXXX"
                maxLength={64}
                autoComplete="off"
                spellCheck={false}
                disabled={busy}
              />
              <button type="submit" className="btn btn-ghost" disabled={busy || !manualCode.trim()}>
                Tra cứu <ArrowRight size={17} />
              </button>
            </div>
          </form>
        </section>
      )}
      <RecentLookups history={history} />
    </div>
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
    <section className="fnb-history studio-panel fnb-history-panel" aria-label="Lịch sử giao món">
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
        <button type="submit" className="btn btn-gold">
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
                      <FnbStatusBadge order={{ ...o, fulfilledAt: null, fulfilledByName: null }} />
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
                          className="btn btn-gold fnb-row-confirm"
                          onClick={() => handleQuickFulfill(o)}
                          disabled={Boolean(fulfillingCode)}
                        >
                          <Popcorn aria-hidden="true" />
                          {isBusyRow ? 'Đang giao...' : 'Xác nhận giao'}
                        </button>
                      ) : (
                        '—'
                      )}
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
            className="btn btn-ghost"
            disabled={loading || page <= 1}
            onClick={() => goPage(page - 1)}
          >
            Trước
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={loading || page >= totalPages}
            onClick={() => goPage(page + 1)}
          >
            Sau
          </button>
        </div>
      </div>
    </section>
  )
}

export function StaffFnbPage() {
  const [tab, setTab] = useState('handover')

  return (
    <AdminLayout>
      <div className="station">
        <header className="admin-title-row">
          <h1>Giao bắp nước</h1>
          <div className="fnb-tabs-pill" role="tablist" aria-label="Chức năng giao bắp nước">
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
        </header>

        {tab === 'handover' ? <HandoverTab /> : <HistoryTab />}
      </div>
    </AdminLayout>
  )
}
