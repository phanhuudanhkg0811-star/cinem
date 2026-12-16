import { useState } from 'react'
import { Popcorn } from 'lucide-react'
import { staffFnbService } from '../../services/staffFnbService'
import { playAdmitFeedback, playDenyFeedback } from '../../utils/scanFeedback'
import { formatShowtime } from '../../utils/staff'
import { fnbErrorMessage, fulfilledText, isCancelled, isFulfilled } from '../../utils/fnbHandover'

export function FnbStatusBadge({ order }) {
  if (isCancelled(order)) return <span className="fnb-badge fnb-badge-cancelled">Đã hủy</span>
  return isFulfilled(order) ? (
    <span className="fnb-badge fnb-badge-done" title={order.fulfilledAt ? formatShowtime(order.fulfilledAt) : undefined}>
      {fulfilledText(order)}
    </span>
  ) : (
    <span className="fnb-badge fnb-badge-pending">Chờ giao</span>
  )
}

/**
 * Status badge plus the confirm button. `order` needs receiptCode and fulfillmentStatus.
 * `onChange(partialOrder)` receives the new state (from the server) to merge into the card.
 */
export function FnbHandoverAction({ order, onChange }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      const data = await staffFnbService.fulfill(order.receiptCode)
      playAdmitFeedback()
      onChange(data)
    } catch (err) {
      playDenyFeedback()
      setError(fnbErrorMessage(err))
      if (err?.response?.status === 409) {
        try {
          const fresh = await staffFnbService.lookup({ code: order.receiptCode })
          onChange(fresh)
        } catch {
          // keep the conflict message; the card refreshes on the next lookup
        }
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fnb-action">
      <FnbStatusBadge order={order} />
      {order?.fulfillmentStatus === 'PENDING' && (
        <button type="button" className="staff-btn staff-btn-primary fnb-confirm" onClick={confirm} disabled={busy}>
          <Popcorn aria-hidden="true" />
          {busy ? 'Đang xác nhận...' : 'Xác nhận đã giao bắp nước'}
        </button>
      )}
      {error && (
        <p className="staff-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
