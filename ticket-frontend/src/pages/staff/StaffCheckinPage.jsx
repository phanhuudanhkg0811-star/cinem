import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Scanner } from '@yudiel/react-qr-scanner'
import {
  Camera,
  CameraOff,
  CircleCheck,
  CircleX,
  DoorOpen,
  History,
  Home,
  Keyboard,
  LayoutDashboard,
  Popcorn,
  ScanLine
} from 'lucide-react'
import { StaffNav } from '../../components/staff/StaffNav'
import { FnbHandoverAction } from '../../components/staff/FnbHandoverStatus'
import { useAuth } from '../../hooks/useAuth'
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
import '../../styles/admin-operations-mobile.css'

const HISTORY_SIZE = 10

function requestErrorMessage(err) {
  const status = err?.response?.status
  if (status === 403) return 'Tài khoản không có quyền soát vé.'
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  return err?.response?.data?.message || 'Không kết nối được máy chủ. Vui lòng thử lại.'
}

function ResultCard({ result, onNext, onFnbChange }) {
  if (!result) {
    return (
      <div className="checkin-result idle" aria-live="polite">
        <ScanLine className="checkin-result-icon" aria-hidden="true" />
        <p className="checkin-result-title">Sẵn sàng quét</p>
        <p className="checkin-muted">Đưa mã QR trên vé vào khung camera, hoặc nhập mã vé bên dưới.</p>
      </div>
    )
  }

  const {
    admitted,
    outcome,
    message,
    ticket,
    fnbLines = [],
    fnbOrder,
    checkedInAt,
    checkedInByName
  } = result
  const tone = admitted ? 'admit' : 'deny'

  return (
    <div className={`checkin-result ${tone}`} role="alert" aria-live="assertive">
      <div className="checkin-result-head">
        {admitted ? (
          <CircleCheck className="checkin-result-icon" aria-hidden="true" />
        ) : (
          <CircleX className="checkin-result-icon" aria-hidden="true" />
        )}
        <div>
          <p className="checkin-result-title">{admitted ? 'MỜI VÀO' : 'TỪ CHỐI'}</p>
          <p className="checkin-result-outcome">{OUTCOME_LABELS[outcome] || outcome}</p>
        </div>
      </div>
      <p className="checkin-result-message">{message}</p>
      <button type="button" className="staff-btn staff-btn-primary checkin-next" onClick={onNext}>
        Quét vé tiếp theo
      </button>

      {ticket && (
        <dl className="checkin-ticket">
          <div className="checkin-seat">
            <dt>Ghế</dt>
            <dd>{ticket.seatCode}</dd>
          </div>
          <div>
            <dt>Phim</dt>
            <dd>{ticket.movieTitle}</dd>
          </div>
          <div>
            <dt>Phòng</dt>
            <dd>
              {ticket.roomName} · {ROOM_TYPE_LABELS[ticket.roomType] || ticket.roomType}
            </dd>
          </div>
          <div>
            <dt>Suất chiếu</dt>
            <dd>{formatShowtime(ticket.startTime)}</dd>
          </div>
          <div>
            <dt>Loại ghế</dt>
            <dd>{ticket.seatType}</dd>
          </div>
          <div>
            <dt>Khách hàng</dt>
            <dd>{ticket.customerName || 'Khách vãng lai'}</dd>
          </div>
          <div>
            <dt>Mã vé</dt>
            <dd className="mono">{ticket.ticketCode}</dd>
          </div>
        </dl>
      )}

      {outcome === 'ALREADY_USED' && checkedInAt && (
        <p className="checkin-used-note">
          Đã soát lúc {formatShowtime(checkedInAt)}
          {checkedInByName ? ` bởi ${checkedInByName}` : ''}.
        </p>
      )}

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

    </div>
  )
}

export function StaffCheckinPage() {
  const { user } = useAuth()
  const [gateId, setGateId] = useState(readSavedGate)
  const [cameraOn, setCameraOn] = useState(true)
  const [cameraError, setCameraError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [history, setHistory] = useState([])
  // The last processed QR is ignored until staff press "next", so a ticket still held in
  // front of the camera does not flip from green to "already used" red. Another ticket is
  // picked up straight away, and its result replaces the card on screen.
  const lastPayloadRef = useRef('')

  const handleNext = useCallback(() => {
    lastPayloadRef.current = ''
    setResult(null)
    setRequestError('')
  }, [])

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
    setBusy(true)
    setRequestError('')
    try {
      const data = await request()
      setResult(data)
      setHistory((prev) =>
        [{ id: `${Date.now()}-${prev.length}`, at: new Date().toISOString(), ...data }, ...prev].slice(
          0,
          HISTORY_SIZE
        )
      )
      if (data?.admitted) {
        playAdmitFeedback()
      } else {
        playDenyFeedback()
      }
    } catch (err) {
      setResult(null)
      setRequestError(requestErrorMessage(err))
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
      submit(() => ticketService.checkin(payload, gateId.trim()))
    },
    [busy, gateId, submit]
  )

  const handleManualSubmit = (e) => {
    e.preventDefault()
    const code = manualCode.trim()
    if (!code || busy) return
    submit(() => ticketService.manualCheckin(code, gateId.trim()))
    setManualCode('')
  }

  const handleGateChange = (e) => {
    setGateId(e.target.value)
    saveGate(e.target.value.trim())
  }

  const handleCameraError = (err) => {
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

  const resultTone = result ? (result.admitted ? 'admit' : 'deny') : ''

  return (
    <div className="staff-shell staff-checkin-shell">
      <header className="staff-header">
        <div className="staff-brand">
          <span className="staff-logo-mark" aria-hidden="true" />
          <div>
            <p className="staff-eyebrow">Cinem · Nhân viên</p>
            <h1>Trạm soát vé</h1>
          </div>
        </div>
        <div className="staff-header-meta">
          <label className="staff-gate">
            <DoorOpen aria-hidden="true" />
            <span className="sr-only">Cổng soát vé</span>
            <input
              type="text"
              value={gateId}
              onChange={handleGateChange}
              placeholder="Cổng (vd: GATE-1)"
              maxLength={50}
            />
          </label>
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

      <main className="staff-main staff-checkin-main">
        <div className={`scan-panel ${resultTone}`}>
          <section className="checkin-camera" aria-label="Quét mã QR">
          <div className="scan-panel-head">
            <h2>
              <ScanLine aria-hidden="true" /> Camera
            </h2>
            <button type="button" className="staff-btn staff-btn-ghost" onClick={toggleCamera}>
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
            {busy && <div className="scan-busy">Đang kiểm tra vé...</div>}
          </div>

          {cameraError && (
            <p className="staff-error" role="alert">
              {cameraError}
            </p>
          )}
          </section>

          <form className="manual-form" onSubmit={handleManualSubmit}>
            <label htmlFor="manual-code">
              <Keyboard aria-hidden="true" /> Nhập mã vé
            </label>
            <div className="manual-row">
              <input
                id="manual-code"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                placeholder="TCK-XXXXXXXX"
                maxLength={32}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="staff-btn staff-btn-primary" disabled={busy || !manualCode.trim()}>
                Soát vé
              </button>
            </div>
          </form>
        </div>

        <section className="result-panel" aria-label="Kết quả soát vé">
          {requestError && (
            <p className="staff-error" role="alert">
              {requestError}
            </p>
          )}
          <ResultCard result={result} onNext={handleNext} onFnbChange={handleFnbChange} />
        </section>

          <section className="scan-history" aria-label="Lượt quét gần đây">
            <h2>
              <History aria-hidden="true" /> Lượt quét gần đây
            </h2>
            {history.length === 0 ? (
              <p className="checkin-muted">Chưa có lượt quét nào trong phiên này.</p>
            ) : (
              <ul>
                {history.map((item) => (
                  <li key={item.id} className={item.admitted ? 'admit' : 'deny'}>
                    <span className="history-time">{formatClock(item.at)}</span>
                    <span className="history-seat">{item.ticket?.seatCode || '—'}</span>
                    <span className="history-outcome">
                      {item.admitted ? (
                        <CircleCheck aria-hidden="true" />
                      ) : (
                        <CircleX aria-hidden="true" />
                      )}
                      {OUTCOME_LABELS[item.outcome] || item.outcome}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
      </main>
    </div>
  )
}
