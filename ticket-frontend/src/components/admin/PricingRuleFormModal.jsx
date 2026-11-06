import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../common/Icons'
import { ConfirmDialog } from './ConfirmDialog'
import { createRule, previewRule, updateRule } from '../../services/pricingService'
import { ROOM_TYPE_LABELS, SEAT_TYPES } from '../../utils/room'
import {
  ADJUSTMENT_TYPE_LABELS,
  CUSTOMER_TYPE_LABELS,
  PRICED_SEAT_TYPES,
  RULE_TYPE_LABELS,
  WEEKDAYS,
  describeAdjustment,
  describeCondition
} from '../../utils/pricing'
import { formatPrice } from '../../utils/movie'
import '../../styles/admin.css'

const KNOWN_FIELDS = [
  'ruleName',
  'ruleType',
  'adjustmentType',
  'adjustmentValue',
  'startTime',
  'endTime',
  'daysOfWeek',
  'holidayDates',
  'customerType',
  'roomTypes',
  'seatTypes',
  'effectiveFrom',
  'effectiveTo',
  'priority'
]
const PRICED_SEAT_OPTIONS = SEAT_TYPES.filter((s) => PRICED_SEAT_TYPES.includes(s.value))
const seatLabel = (value) => SEAT_TYPES.find((s) => s.value === value)?.label ?? value
const hhmm = (t) => (t ? String(t).slice(0, 5) : '')
const today = () => new Date().toISOString().slice(0, 10)

function toForm(rule) {
  return {
    ruleName: rule?.ruleName ?? '',
    ruleType: rule?.ruleType ?? 'TIME_SLOT',
    adjustmentType: rule?.adjustmentType ?? 'FIXED',
    adjustmentValue: rule ? String(rule.adjustmentValue) : '',
    startTime: hhmm(rule?.startTime),
    endTime: hhmm(rule?.endTime),
    daysOfWeek: [...(rule?.daysOfWeek ?? [])].sort(),
    holidayDates: [...(rule?.holidayDates ?? [])].sort(),
    customerType: rule?.customerType ?? 'STUDENT',
    roomTypes: [...(rule?.roomTypes ?? [])].sort(),
    seatTypes: [...(rule?.seatTypes ?? [])].sort(),
    effectiveFrom: rule?.effectiveFrom ?? today(),
    effectiveTo: rule?.effectiveTo ?? '',
    priority: rule ? String(rule.priority) : '10'
  }
}

// Only the condition fields of the chosen rule type are sent.
function toBody(form) {
  const t = form.ruleType
  return {
    ruleName: form.ruleName.trim(),
    ruleType: t,
    adjustmentType: form.adjustmentType,
    adjustmentValue: form.adjustmentValue === '' ? null : Number(form.adjustmentValue),
    startTime: t === 'TIME_SLOT' ? form.startTime || null : null,
    endTime: t === 'TIME_SLOT' ? form.endTime || null : null,
    daysOfWeek: t === 'DAY_OF_WEEK' ? form.daysOfWeek : [],
    holidayDates: t === 'HOLIDAY' ? form.holidayDates : [],
    customerType: t === 'CUSTOMER_TYPE' ? form.customerType : null,
    roomTypes: form.roomTypes,
    seatTypes: form.seatTypes,
    effectiveFrom: form.effectiveFrom || null,
    effectiveTo: form.effectiveTo || null,
    priority: form.priority === '' ? null : Number(form.priority)
  }
}

// Same shape as RoomFormModal: a 400 field map becomes field errors, the rest a general message.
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

function toggle(list, value) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value].sort()
}

/** Add or edit a pricing rule. Saving needs a successful, still-current preview with no conflicts. */
export function PricingRuleFormModal({ rule, onClose, onSaved }) {
  const isEdit = Boolean(rule)
  const initial = useMemo(() => toForm(rule), [rule])
  const [form, setForm] = useState(initial)
  const [holidayInput, setHolidayInput] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [preview, setPreview] = useState(null) // { snapshot, data }
  const [conflictsHidden, setConflictsHidden] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const dirty = JSON.stringify(form) !== JSON.stringify(initial)
  const snapshot = JSON.stringify(toBody(form))
  const previewCurrent = preview?.snapshot === snapshot
  const conflicts = previewCurrent ? preview.data.conflicts : []
  const canSave = previewCurrent && conflicts.length === 0

  const requestClose = () => (dirty ? setConfirming(true) : onClose())

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || confirming) return
      if (dirty) setConfirming(true)
      else onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dirty, confirming, onClose])

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const addHoliday = () => {
    if (!holidayInput) return
    set('holidayDates', [...new Set([...form.holidayDates, holidayInput])].sort())
    setHolidayInput('')
  }

  const runPreview = async (nextForm = form) => {
    setFieldErrors({})
    setGeneralError('')
    setConflictsHidden(false)
    setBusy(true)
    try {
      const body = toBody(nextForm)
      const data = await previewRule(body, rule?.id)
      setPreview({ snapshot: JSON.stringify(body), data })
    } catch (err) {
      const { fields, general } = readErrors(err)
      setFieldErrors(fields)
      setGeneralError(general)
      setPreview(null)
    } finally {
      setBusy(false)
    }
  }

  const useSuggestedPriority = () => {
    const next = { ...form, priority: String(preview.data.suggestedPriority) }
    setForm(next)
    runPreview(next)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!canSave) return
    setFieldErrors({})
    setGeneralError('')
    setBusy(true)
    try {
      const body = toBody(form)
      if (isEdit) await updateRule(rule.id, body)
      else await createRule(body)
      onSaved(isEdit ? 'Đã cập nhật quy tắc giá.' : 'Đã thêm quy tắc giá.')
    } catch (err) {
      // 409 (conflict found at save time) and other server errors stay in the form.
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

  const t = form.ruleType
  const title = isEdit ? 'Sửa quy tắc giá' : 'Thêm quy tắc giá'

  return (
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal room-modal">
        <button type="button" className="icon-btn close" onClick={requestClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>{title}</h3>

        <form onSubmit={submit} noValidate className="movie-form">
          {generalError && (
            <p className="form-banner" role="alert">
              {generalError}
            </p>
          )}

          <label className="fld span-2">
            <span>Tên quy tắc *</span>
            <input value={form.ruleName} onChange={(e) => set('ruleName', e.target.value)} maxLength={100} />
            {err('ruleName')}
          </label>

          <label className="fld">
            <span>Loại quy tắc *</span>
            <select value={form.ruleType} onChange={(e) => set('ruleType', e.target.value)}>
              {Object.entries(RULE_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {err('ruleType')}
          </label>

          <label className="fld">
            <span>Độ ưu tiên *</span>
            <input type="number" min={0} value={form.priority} onChange={(e) => set('priority', e.target.value)} />
            {err('priority')}
          </label>

          <label className="fld">
            <span>Cách điều chỉnh *</span>
            <select value={form.adjustmentType} onChange={(e) => set('adjustmentType', e.target.value)}>
              {Object.entries(ADJUSTMENT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {err('adjustmentType')}
          </label>

          <label className="fld">
            <span>{form.adjustmentType === 'PERCENT' ? 'Mức (%) *' : 'Mức (đ) *'}</span>
            <input
              type="number"
              min={0}
              max={form.adjustmentType === 'PERCENT' ? 100 : undefined}
              step={form.adjustmentType === 'PERCENT' ? 1 : 1000}
              value={form.adjustmentValue}
              onChange={(e) => set('adjustmentValue', e.target.value)}
            />
            {err('adjustmentValue')}
          </label>

          {t === 'TIME_SLOT' && (
            <>
              <label className="fld">
                <span>Từ giờ *</span>
                <input type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} />
                {err('startTime')}
              </label>
              <label className="fld">
                <span>Đến giờ *</span>
                <input type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} />
                {err('endTime')}
              </label>
            </>
          )}

          {t === 'DAY_OF_WEEK' && (
            <fieldset className="fld span-2">
              <legend>Ngày trong tuần *</legend>
              <div className="chip-row">
                {WEEKDAYS.map((d) => (
                  <label key={d.value} className="chip-check">
                    <input
                      type="checkbox"
                      checked={form.daysOfWeek.includes(d.value)}
                      onChange={() => set('daysOfWeek', toggle(form.daysOfWeek, d.value))}
                    />
                    <span>{d.label}</span>
                  </label>
                ))}
              </div>
              {err('daysOfWeek')}
            </fieldset>
          )}

          {t === 'HOLIDAY' && (
            <div className="fld span-2">
              <span>Ngày lễ *</span>
              <div className="inline-edit">
                <input
                  type="date"
                  value={holidayInput}
                  onChange={(e) => setHolidayInput(e.target.value)}
                  aria-label="Chọn ngày lễ"
                />
                <button type="button" className="btn btn-ghost btn-sm" onClick={addHoliday}>
                  Thêm ngày
                </button>
              </div>
              {form.holidayDates.length > 0 && (
                <div className="chip-row">
                  {form.holidayDates.map((d) => (
                    <span key={d} className="chip-tag">
                      {d}
                      <button
                        type="button"
                        aria-label={`Bỏ ngày ${d}`}
                        onClick={() =>
                          set(
                            'holidayDates',
                            form.holidayDates.filter((x) => x !== d)
                          )
                        }
                      >
                        <Icon name="x" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {err('holidayDates')}
            </div>
          )}

          {t === 'CUSTOMER_TYPE' && (
            <label className="fld span-2">
              <span>Loại khách *</span>
              <select value={form.customerType} onChange={(e) => set('customerType', e.target.value)}>
                {Object.entries(CUSTOMER_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {err('customerType')}
            </label>
          )}

          <fieldset className="fld">
            <legend>Định dạng phòng (không chọn = tất cả)</legend>
            <div className="chip-row">
              {Object.entries(ROOM_TYPE_LABELS).map(([value, label]) => (
                <label key={value} className="chip-check">
                  <input
                    type="checkbox"
                    checked={form.roomTypes.includes(value)}
                    onChange={() => set('roomTypes', toggle(form.roomTypes, value))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {err('roomTypes')}
          </fieldset>

          <fieldset className="fld">
            <legend>Loại ghế (không chọn = tất cả)</legend>
            <div className="chip-row">
              {PRICED_SEAT_OPTIONS.map((s) => (
                <label key={s.value} className="chip-check">
                  <input
                    type="checkbox"
                    checked={form.seatTypes.includes(s.value)}
                    onChange={() => set('seatTypes', toggle(form.seatTypes, s.value))}
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
            {err('seatTypes')}
          </fieldset>

          <label className="fld">
            <span>Hiệu lực từ *</span>
            <input type="date" value={form.effectiveFrom} onChange={(e) => set('effectiveFrom', e.target.value)} />
            {err('effectiveFrom')}
          </label>

          <label className="fld">
            <span>Hiệu lực đến (bỏ trống = không giới hạn)</span>
            <input type="date" value={form.effectiveTo} onChange={(e) => set('effectiveTo', e.target.value)} />
            {err('effectiveTo')}
          </label>

          {previewCurrent && (
            <div className="span-2 rule-preview" aria-live="polite">
              <h4>Giá trước và sau khi áp dụng</h4>
              <div className="table-wrap">
                <table className="admin-table preview-table">
                  <thead>
                    <tr>
                      <th>Định dạng</th>
                      <th>Loại ghế</th>
                      <th>Trước</th>
                      <th>Sau</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.data.samples.map((s) => (
                      <tr key={`${s.roomType}-${s.seatType}`}>
                        <td>{ROOM_TYPE_LABELS[s.roomType] ?? s.roomType}</td>
                        <td>{seatLabel(s.seatType)}</td>
                        <td>{formatPrice(s.priceBefore)}</td>
                        <td>
                          <strong>{formatPrice(s.priceAfter)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {conflicts.length > 0 && !conflictsHidden && (
            <div className="span-2 form-banner conflict-box" role="alert">
              <strong>Quy tắc này trùng với {conflicts.length} quy tắc khác:</strong>
              <ul>
                {conflicts.map((c) => (
                  <li key={c.id}>
                    {c.ruleName} ({RULE_TYPE_LABELS[c.ruleType]}, {describeCondition(c)},{' '}
                    {describeAdjustment(c, formatPrice)}, ưu tiên {c.priority})
                  </li>
                ))}
              </ul>
              <div className="conflict-actions">
                <button type="button" className="btn btn-gold btn-sm" onClick={useSuggestedPriority} disabled={busy}>
                  Dùng độ ưu tiên gợi ý ({preview.data.suggestedPriority})
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConflictsHidden(true)}>
                  Sửa điều kiện
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
                  Hủy
                </button>
              </div>
            </div>
          )}
          {conflicts.length > 0 && conflictsHidden && (
            <p className="span-2 admin-muted">Đã có xung đột. Sửa điều kiện rồi bấm “Xem trước” lại.</p>
          )}

          <div className="modal-actions span-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={requestClose} disabled={busy}>
              Hủy
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => runPreview()} disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Xem trước'}
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy || !canSave}>
              {busy ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm quy tắc'}
            </button>
          </div>
          {!canSave && (
            <p className="span-2 admin-muted">
              {preview && !previewCurrent
                ? 'Form đã thay đổi, hãy xem trước lại trước khi lưu.'
                : 'Bấm “Xem trước” để bật nút lưu.'}
            </p>
          )}
        </form>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Thay đổi chưa lưu"
          message="Bỏ các thay đổi chưa lưu?"
          confirmLabel="Bỏ thay đổi"
          onCancel={() => setConfirming(false)}
          onConfirm={onClose}
        />
      )}
    </div>
  )
}
