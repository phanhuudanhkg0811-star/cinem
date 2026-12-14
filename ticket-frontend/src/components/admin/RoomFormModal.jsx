import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../common/Icons'
import { CustomSelect } from '../common/CustomSelect'
import { ErrorState } from '../common/StateViews'
import { ConfirmDialog } from './ConfirmDialog'
import { SeatLayoutEditor } from './SeatLayoutEditor'
import { useQuery } from '../../hooks/useQuery'
import { createRoom, getRoomMatrix, saveRoomLayout, updateRoom } from '../../services/catalogService'
import { buildGrid, countByType, MAX_COLUMNS, MAX_ROWS, ROOM_TYPE_LABELS } from '../../utils/room'
import '../../styles/admin.css'

const KNOWN_FIELDS = ['name', 'roomType', 'rows', 'columns', 'seats']
const DISCARD_MESSAGE = 'Bỏ các thay đổi chưa lưu?'
const ROOM_TYPE_OPTIONS = Object.entries(ROOM_TYPE_LABELS).map(([value, label]) => ({ value, label }))

// Closes on Escape, or asks to discard first when there are unsaved changes.
function useCloseGuard(dirty, onClose) {
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || confirming) return
      if (dirty) setConfirming(true)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dirty, confirming, onClose])

  const requestClose = () => (dirty ? setConfirming(true) : onClose())
  return { confirming, setConfirming, requestClose }
}

function DiscardDialog({ onCancel, onConfirm }) {
  return (
    <ConfirmDialog
      title="Thay đổi chưa lưu"
      message={DISCARD_MESSAGE}
      confirmLabel="Bỏ thay đổi"
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  )
}

// Maps a 400 field map to field errors; anything else becomes the general message.
function readErrors(err) {
  if (err.status === 400 && err.data && typeof err.data === 'object') {
    const fields = {}
    const extra = []
    Object.entries(err.data).forEach(([key, msg]) => {
      const base = key.replace(/\[.*$/, '').split('.')[0]
      if (KNOWN_FIELDS.includes(base)) fields[base] = fields[base] ? `${fields[base]} ${msg}` : msg
      else extra.push(String(msg))
    })
    return { fields, general: extra.join(' ') || (Object.keys(fields).length ? '' : err.message) }
  }
  return { fields: {}, general: err.message }
}

/** Add room (name, type, grid size, seat painting) or edit an existing room's name and type. */
export function RoomFormModal({ room, onClose, onSaved }) {
  const isEdit = Boolean(room)
  const [form, setForm] = useState({
    name: room?.name ?? '',
    roomType: room?.roomType ?? 'ROOM_2D',
    rows: '8',
    columns: '12'
  })
  const [seats, setSeats] = useState(null) // generated grid (create only)
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [busy, setBusy] = useState(false)

  const dirty = isEdit
    ? form.name !== room.name || form.roomType !== room.roomType
    : form.name.trim() !== '' || seats !== null
  const { confirming, setConfirming, requestClose } = useCloseGuard(dirty, onClose)

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const generate = () => {
    const rows = Number(form.rows)
    const columns = Number(form.columns)
    const errors = {}
    if (!Number.isInteger(rows) || rows < 1 || rows > MAX_ROWS) errors.rows = `Số hàng từ 1 đến ${MAX_ROWS}.`
    if (!Number.isInteger(columns) || columns < 1 || columns > MAX_COLUMNS) {
      errors.columns = `Số cột từ 1 đến ${MAX_COLUMNS}.`
    }
    setFieldErrors(errors)
    setGeneralError('')
    if (Object.keys(errors).length === 0) setSeats(buildGrid(rows, columns))
  }

  const paint = (seat, seatType) =>
    setSeats((prev) =>
      prev.map((s) => (s.seatRow === seat.seatRow && s.seatColumn === seat.seatColumn ? { ...s, seatType } : s))
    )

  const submit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError('')
    if (!form.name.trim()) {
      setFieldErrors({ name: 'Vui lòng nhập tên phòng.' })
      return
    }
    if (!isEdit) {
      if (!seats) {
        setGeneralError('Hãy tạo sơ đồ ghế trước khi lưu.')
        return
      }
      if (seats.length - countByType(seats).BLOCKED === 0) {
        setGeneralError('Phòng phải có ít nhất một ghế hoạt động.')
        return
      }
    }
    setBusy(true)
    try {
      if (isEdit) {
        await updateRoom(room.id, { name: form.name.trim(), roomType: form.roomType })
        onSaved('Đã cập nhật phòng chiếu.')
      } else {
        await createRoom({
          name: form.name.trim(),
          roomType: form.roomType,
          rows: Number(form.rows),
          columns: Number(form.columns),
          seats: seats
            .filter((s) => s.seatType !== 'STANDARD')
            .map((s) => ({ seatRow: s.seatRow, seatColumn: s.seatColumn, seatType: s.seatType }))
        })
        onSaved('Đã thêm phòng chiếu mới.')
      }
    } catch (err) {
      const { fields, general } = readErrors(err)
      setFieldErrors(fields)
      setGeneralError(general)
    } finally {
      setBusy(false)
    }
  }

  const err = (key) =>
    fieldErrors[key] ? (
      <span className="fld-error" role="alert">
        {fieldErrors[key]}
      </span>
    ) : null

  return (
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label={isEdit ? 'Sửa phòng chiếu' : 'Thêm phòng chiếu'}>
      <div className="modal room-modal">
        <button type="button" className="icon-btn close" onClick={requestClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>{isEdit ? 'Sửa phòng chiếu' : 'Thêm phòng chiếu'}</h3>

        <form onSubmit={submit} noValidate className="movie-form">
          {generalError && (
            <p className="form-banner" role="alert">
              {generalError}
            </p>
          )}

          <label className="fld">
            <span>Tên phòng *</span>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={100} />
            {err('name')}
          </label>

          <div className="fld">
            <span>Loại phòng *</span>
            <CustomSelect
              value={form.roomType}
              onChange={(val) => set('roomType', val)}
              options={ROOM_TYPE_OPTIONS}
              ariaLabel="Loại phòng"
              showSublabelInTrigger={false}
            />
            {err('roomType')}
          </div>

          {!isEdit && (
            <>
              <label className="fld">
                <span>Số hàng (A-Z, tối đa {MAX_ROWS}) *</span>
                <input
                  type="number"
                  min={1}
                  max={MAX_ROWS}
                  value={form.rows}
                  disabled={seats !== null}
                  onChange={(e) => set('rows', e.target.value)}
                />
                {err('rows')}
              </label>

              <label className="fld">
                <span>Số ghế mỗi hàng (tối đa {MAX_COLUMNS}) *</span>
                <input
                  type="number"
                  min={1}
                  max={MAX_COLUMNS}
                  value={form.columns}
                  disabled={seats !== null}
                  onChange={(e) => set('columns', e.target.value)}
                />
                {err('columns')}
              </label>

              <div className="span-2 room-generate">
                {seats === null ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={generate}>
                    Tạo sơ đồ ghế
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSeats(null)}>
                      Đổi kích thước
                    </button>
                    <span className="admin-muted">Đổi kích thước sẽ xóa các ghế đã tô.</span>
                  </>
                )}
                {err('seats')}
              </div>

              {seats !== null && (
                <div className="span-2">
                  <SeatLayoutEditor seats={seats} onPaint={paint} />
                </div>
              )}
            </>
          )}

          <div className="modal-actions span-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={requestClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
              {busy ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm phòng'}
            </button>
          </div>
        </form>
      </div>

      {confirming && <DiscardDialog onCancel={() => setConfirming(false)} onConfirm={onClose} />}
    </div>
  )
}

/** Loads a saved room's seats and sends back only the seats whose type changed. */
export function RoomLayoutModal({ room, onClose, onSaved }) {
  const fetcher = useCallback(() => getRoomMatrix(room.id), [room.id])
  const { data, error, loading, reload } = useQuery(fetcher)
  const [changes, setChanges] = useState({}) // seat id -> new seatType
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)

  const dirty = Object.keys(changes).length > 0
  const { confirming, setConfirming, requestClose } = useCloseGuard(dirty, onClose)

  const seats = (data?.seats ?? []).map((s) => (changes[s.id] ? { ...s, seatType: changes[s.id] } : s))

  const paint = (seat, seatType) => {
    const original = data.seats.find((s) => s.id === seat.id)
    setChanges((prev) => {
      const next = { ...prev }
      if (original.seatType === seatType) delete next[seat.id]
      else next[seat.id] = seatType
      return next
    })
  }

  const save = async () => {
    setBusy(true)
    setSaveError('')
    try {
      await saveRoomLayout(
        room.id,
        Object.entries(changes).map(([id, seatType]) => ({ id: Number(id), seatType }))
      )
      onSaved(`Đã lưu sơ đồ ghế phòng "${room.name}".`)
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label="Sơ đồ ghế">
      <div className="modal room-modal">
        <button type="button" className="icon-btn close" onClick={requestClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>Sơ đồ ghế - {room.name}</h3>

        {saveError && (
          <p className="form-banner" role="alert">
            {saveError}
          </p>
        )}

        {error && <ErrorState message={error.message} onRetry={reload} />}
        {loading && <p className="admin-muted">Đang tải sơ đồ ghế...</p>}
        {data && <SeatLayoutEditor seats={seats} onPaint={paint} />}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={requestClose} disabled={busy}>
            Hủy
          </button>
          <button type="button" className="btn btn-gold btn-sm" onClick={save} disabled={busy || !dirty}>
            {busy ? 'Đang lưu...' : 'Lưu sơ đồ'}
          </button>
        </div>
      </div>

      {confirming && <DiscardDialog onCancel={() => setConfirming(false)} onConfirm={onClose} />}
    </div>
  )
}
