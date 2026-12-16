import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { posterOf, formatTime } from '../../utils/movie'
import { SEAT_TYPES } from '../../utils/room'
import '../../styles/gate.css'
import readerUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { Scanner, prepareZXingModule } from '@yudiel/react-qr-scanner'
import {
  Camera,
  CameraOff,
  CircleCheck,
  CircleX,
  DoorOpen,
  ScanQrCode,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Keyboard,
  Popcorn,
  ScanLine
} from 'lucide-react'

import { FnbHandoverAction } from '../../components/staff/FnbHandoverStatus'

import { ticketService } from '../../services/ticketService'
import { playAdmitFeedback, playDenyFeedback } from '../../utils/scanFeedback'
import {
  OUTCOME_LABELS,
  ROOM_TYPE_LABELS,
  formatClock,
  formatShowtime,
  readSavedGate,
  saveGate
} from '../../utils/staff'
import '../../styles/staff.css'

// Resolve the decoder locally so gate staff do not depend on a public CDN.
prepareZXingModule({
  overrides: { locateFile: (file, prefix) => (file.endsWith('.wasm') ? readerUrl : prefix + file) }
})

const HISTORY_SIZE = 10

function requestErrorMessage(err) {
  const status = err?.response?.status
  if (status === 403) return 'Tài khoản không có quyền soát vé.'
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  return err?.response?.data?.message || 'Không kết nối được máy chủ. Vui lòng thử lại.'
}

function ResultCard({ result, onNext, onFnbChange, gateId }) {
  const { admitted, outcome, ticket, checkedInAt, checkedInByName, fnbOrder, fnbLines = [] } = result
  const used = outcome === 'ALREADY_USED'
  return (
    <section className="gate-stub studio-panel">
      <div className={'gate-decision ' + (admitted ? 'allow' : 'deny')} role="alert">
        {admitted ? <CircleCheck size={40} /> : <CircleX size={40} />}
        <div>
          <h2>{admitted ? 'Mời vào rạp' : OUTCOME_LABELS[outcome] || 'Từ chối'}</h2>
          <p>
            {admitted
              ? ['Vé hợp lệ', gateId, formatClock(checkedInAt)].filter(Boolean).join(' · ')
              : result.message}
          </p>
          {used && checkedInAt && (
            <p>
              Đã soát lúc {formatShowtime(checkedInAt)} {checkedInByName && 'bởi ' + checkedInByName}
            </p>
          )}
        </div>
      </div>
      {ticket && (
        <div className="stub-info">
          <div className="gate-movie">
            <img className="gate-poster" src={posterOf(ticket)} alt="" />
            <div>
              <h2>{ticket.movieTitle}</h2>
              <small>
                {[
                  ROOM_TYPE_LABELS[ticket.roomType] ?? ticket.roomType,
                  SEAT_TYPES.find((t) => t.value === ticket.seatType)?.label ?? ticket.seatType,
                  ticket.startTime &&
                    new Date(ticket.startTime).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </div>
          </div>
          <div className="stub-facts">
            <div>
              <small>Phòng</small>
              <b>{ticket.roomName?.replace(/^Phòng\s+/i, '')}</b>
            </div>
            <div>
              <small>Ghế</small>
              <b>{ticket.seatCode}</b>
            </div>
            <div>
              <small>Giờ chiếu</small>
              <b>{formatTime(ticket.startTime)}</b>
            </div>
          </div>
          <div className="gate-meta">
            <span>Khách hàng</span>
            <b>{ticket.customerName || 'Khách vãng lai'}</b>
          </div>
          <div className="gate-meta">
            <span>Mã vé</span>
            <b>{ticket.ticketCode}</b>
          </div>
        </div>
      )}
      <div className="tear" />
      <div className="stub-action">
        {/* Focus lands here so Enter (or a USB scanner's Enter) moves straight to the next ticket. */}
        <button className="btn btn-gold" type="button" onClick={onNext} autoFocus>
          <ScanLine size={19} />
          Quét tiếp
        </button>
      </div>
      {fnbOrder && (
        <div className="checkin-fnb">
          <p className="checkin-fnb-title">
            <Popcorn aria-hidden="true" /> Combo bắp nước
            <span className="mono fnb-code">{fnbOrder.receiptCode}</span>
          </p>
          {fnbLines.length > 0 && (
            <ul>
              {fnbLines.map((line) => (
                <li key={line.itemName}>
                  <span>{line.itemName}</span>
                  <strong>× {line.quantity}</strong>
                </li>
              ))}
            </ul>
          )}
          <FnbHandoverAction order={fnbOrder} onChange={onFnbChange} />
        </div>
      )}
    </section>
  )
}
function RecentScans({ history }) {
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(false)
  const rows = history.filter((x) => filter === 'all' || x.admitted === (filter === 'ok'))
  return (
    <section className="gate-log studio-panel">
      <header>
        <h2>Lượt quét gần đây</h2>
        <label className="gate-filter">
          <select aria-label="Lọc lượt quét" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả</option>
            <option value="ok">Đã vào</option>
            <option value="deny">Từ chối</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </header>
      <div className="gate-entries">
        {!rows.length && (
          <p className="table-note">
            {history.length ? 'Không có lượt quét phù hợp.' : 'Chưa có lượt quét trong phiên này.'}
          </p>
        )}
        {rows.slice(0, expanded ? HISTORY_SIZE : 5).map(({ id, ticket, admitted, outcome, at, message }) => (
          <details key={id}>
            <summary className="read-log">
              <img src={posterOf(ticket)} alt="" className="gate-poster" />
              <span className="gate-what">
                <strong>{ticket?.movieTitle || 'Không xác định được vé'}</strong>
                <small>
                  {ticket && (
                    <>
                      {ticket.roomName} · Ghế <span>{ticket.seatCode}</span>
                    </>
                  )}
                </small>
              </span>
              <span className="gate-when">
                <b className={admitted ? 'green' : 'red'}>
                  {admitted ? <CircleCheck size={15} /> : <CircleX size={15} />}
                  {admitted ? 'Đã vào' : OUTCOME_LABELS[outcome] || 'Từ chối'}
                </b>
                <small>{formatClock(at)}</small>
              </span>
            </summary>
            <p>
              {ticket?.ticketCode} {message}
            </p>
          </details>
        ))}
      </div>
      {rows.length > 5 && (
        <button className="btn gate-more" type="button" onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp /> : <ChevronDown />}
          {expanded ? 'Thu gọn' : 'Xem tất cả (' + rows.length + ')'}
        </button>
      )}
    </section>
  )
}
export function StaffCheckinPage() {
  const inFlight = useRef(false)
  const [gateId, setGateId] = useState(readSavedGate)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [history, setHistory] = useState([])
  // Only accept another QR after staff have acknowledged the current result.
  const lastPayloadRef = useRef('')
  const manualInputRef = useRef(null)
  // Set when the code field should take focus again once the reader is back and idle.
  const refocusManual = useRef(false)

  useEffect(() => {
    if (result || busy || !refocusManual.current) return
    refocusManual.current = false
    manualInputRef.current?.focus()
  }, [result, busy])

  const handleNext = useCallback(() => {
    lastPayloadRef.current = ''
    // With the camera on, a focused field would open the phone keyboard over the preview.
    refocusManual.current = !cameraOn
    setResult(null)
    setRequestError('')
    setCameraError('')
  }, [cameraOn])

  const handleFnbChange = useCallback((data) => {
    if (!data) return
    setResult((prev) =>
      prev?.fnbOrder
        ? {
            ...prev,
            fnbOrder: {
              ...prev.fnbOrder,
              fulfillmentStatus: data.fulfillmentStatus,
              fulfilledAt: data.fulfilledAt,
              fulfilledByName: data.fulfilledByName
            }
          }
        : prev
    )
  }, [])

  const submit = useCallback(async (request) => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setRequestError('')
    try {
      const data = await request()
      setResult(data)
      if (document.scrollingElement?.scrollTop) window.scrollTo(0, 0)
      setHistory((prev) =>
        [
          {
            id: `${Date.now()}-${prev.length}`,
            at: (data.admitted && data.checkedInAt) || new Date().toISOString(),
            ...data
          },
          ...prev
        ].slice(0, HISTORY_SIZE)
      )
      if (data?.admitted) {
        playAdmitFeedback()
      } else {
        playDenyFeedback()
      }
    } catch (err) {
      lastPayloadRef.current = ''
      setCameraOn(false)
      setResult(null)
      setRequestError(requestErrorMessage(err))
      playDenyFeedback()
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }, [])

  const handleScan = useCallback(
    (codes) => {
      const payload = codes?.[0]?.rawValue?.trim()
      if (!payload || result || busy || payload === lastPayloadRef.current) return
      lastPayloadRef.current = payload
      submit(() => ticketService.checkin(payload, gateId.trim()))
    },
    [busy, result, gateId, submit]
  )

  const handleManualSubmit = (e) => {
    e.preventDefault()
    const code = manualCode.trim()
    if (!code || busy) return
    refocusManual.current = true
    submit(() => ticketService.manualCheckin(code, gateId.trim()))
    setManualCode('')
  }

  const handleGateChange = (e) => {
    setGateId(e.target.value)
    saveGate(e.target.value.trim())
  }

  const handleCameraError = (err) => {
    setCameraOn(false)
    setCameraError(
      err?.message
        ? `Không mở được camera: ${err.message}`
        : 'Không mở được camera. Hãy cấp quyền camera hoặc dùng nhập mã vé.'
    )
  }

  const toggleCamera = () => {
    setCameraError('')
    setCameraOn((on) => !on)
  }

  return (
    <AdminLayout>
      <div className="station">
        <header className="admin-title-row">
          <h1>Soát vé</h1>
          <label className="gate-pick">
            <DoorOpen size={17} />
            <input
              value={gateId}
              aria-label="Cổng soát vé"
              placeholder="Nhập cổng"
              maxLength={50}
              disabled={busy || !!result}
              onChange={handleGateChange}
            />
          </label>
        </header>
        <div className="gate-layout">
          {result ? (
            <ResultCard
              key={history[0]?.id}
              result={result}
              onNext={handleNext}
              onFnbChange={handleFnbChange}
              gateId={gateId.trim()}
            />
          ) : (
            <section className="gate-reader studio-panel">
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
                  {busy ? 'Đang kiểm tra vé…' : cameraOn ? 'Đang quét' : 'Sẵn sàng quét'}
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
                <label htmlFor="manual-code">
                  <Keyboard size={19} />
                  Nhập mã vé
                </label>
                <div className="gate-entry">
                  <input
                    id="manual-code"
                    ref={manualInputRef}
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                    autoComplete="off"
                    placeholder="TCK-XXXXXXXX"
                    spellCheck={false}
                    maxLength={32}
                    disabled={busy}
                  />
                  <button type="submit" className="btn btn-ghost" disabled={busy || !manualCode.trim()}>
                    Soát vé <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </section>
          )}
          <RecentScans history={history} />
        </div>
      </div>
    </AdminLayout>
  )
}
