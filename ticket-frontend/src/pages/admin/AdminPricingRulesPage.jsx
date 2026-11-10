import { useCallback, useState } from 'react'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { PricingRuleFormModal } from '../../components/admin/PricingRuleFormModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { estimatePrice, getBaseMatrix, getRules, saveBaseMatrix, setRuleStatus } from '../../services/pricingService'
import { ROOM_TYPE_LABELS, SEAT_TYPES } from '../../utils/room'
import {
  CUSTOMER_TYPE_LABELS,
  PRICED_SEAT_TYPES,
  RULE_TYPE_LABELS,
  describeAdjustment,
  describeCondition,
  describeEffective,
  isDiscountRule,
  todayInVietnam
} from '../../utils/pricing'
import { formatPrice } from '../../utils/movie'
import '../../styles/admin.css'

const ROOM_TYPES = Object.keys(ROOM_TYPE_LABELS)
const SEAT_OPTIONS = SEAT_TYPES.filter((s) => PRICED_SEAT_TYPES.includes(s.value))
const cellKey = (roomType, seatType) => `${roomType}|${seatType}`

function BaseMatrixSection({ showToast }) {
  const fetcher = useCallback(() => getBaseMatrix(), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const [draft, setDraft] = useState(null) // null = not editing, else { key: string }
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')

  const amounts = {}
  ;(data?.cells ?? []).forEach((c) => {
    amounts[cellKey(c.roomType, c.seatType)] = c.amount
  })

  const startEdit = () => {
    const next = {}
    ROOM_TYPES.forEach((r) =>
      SEAT_OPTIONS.forEach((s) => {
        next[cellKey(r, s.value)] = String(amounts[cellKey(r, s.value)] ?? '')
      })
    )
    setDraft(next)
    setSaveError('')
  }

  const save = async () => {
    const cells = []
    for (const r of ROOM_TYPES) {
      for (const s of SEAT_OPTIONS) {
        const amount = Number(draft[cellKey(r, s.value)])
        if (!Number.isInteger(amount) || amount <= 0 || amount % 1000 !== 0) {
          setSaveError('Giá phải lớn hơn 0 và là bội số của 1.000đ.')
          return
        }
        cells.push({ roomType: r, seatType: s.value, amount })
      }
    }
    setBusy(true)
    setSaveError('')
    try {
      await saveBaseMatrix(cells)
      showToast('Đã lưu bảng giá cơ bản.')
      setDraft(null)
      reload()
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="pricing-section" aria-labelledby="pricing-matrix-title">
      <div className="pricing-section-head">
        <div>
          <h2 id="pricing-matrix-title">Bảng giá cơ bản</h2>
          <p className="admin-muted">Đơn vị VND. Giá ghế thường sẽ tự điền khi tạo suất chiếu.</p>
        </div>
        <div className="pricing-section-actions">
          {draft ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft(null)} disabled={busy}>
                Hủy
              </button>
              <button type="button" className="btn btn-gold btn-sm" onClick={save} disabled={busy}>
                {busy ? 'Đang lưu...' : 'Lưu'}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={startEdit} disabled={!data}>
              Sửa
            </button>
          )}
        </div>
      </div>

      {saveError && (
        <p className="form-banner" role="alert">
          {saveError}
        </p>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="table-wrap" aria-busy={loading}>
          <table className="admin-table matrix-table">
            <thead>
              <tr>
                <th>Định dạng</th>
                {SEAT_OPTIONS.map((s) => (
                  <th key={s.value}>Ghế {s.label.toLowerCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={SEAT_OPTIONS.length + 1} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading &&
                ROOM_TYPES.map((r) => (
                  <tr key={r}>
                    <td className="cell-title">{ROOM_TYPE_LABELS[r]}</td>
                    {SEAT_OPTIONS.map((s) => {
                      const key = cellKey(r, s.value)
                      return (
                        <td key={s.value}>
                          {draft ? (
                            <input
                              type="number"
                              min={1000}
                              step={1000}
                              className="matrix-input"
                              value={draft[key]}
                              aria-label={`${ROOM_TYPE_LABELS[r]}, ghế ${s.label.toLowerCase()} (VND)`}
                              onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                            />
                          ) : amounts[key] !== undefined ? (
                            formatPrice(amounts[key])
                          ) : (
                            '-'
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="admin-muted">Đổi giá ghế thường không làm đổi giá của các suất đã tạo.</p>
    </section>
  )
}

function RulesSection({ showToast }) {
  const fetcher = useCallback(() => getRules(), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const [editing, setEditing] = useState(null) // null | 'new' | rule
  const [disabling, setDisabling] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const changeStatus = async (rule, active) => {
    setBusy(true)
    setActionError('')
    try {
      await setRuleStatus(rule.id, active)
      showToast(active ? 'Đã bật quy tắc giá.' : 'Đã tắt quy tắc giá.')
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
      setDisabling(null)
    }
  }

  const rules = data ?? []

  return (
    <section className="pricing-section" aria-labelledby="pricing-rules-title">
      <div className="pricing-section-head">
        <div>
          <h2 id="pricing-rules-title">Quy tắc giá</h2>
          <p className="admin-muted">Trong cùng một loại, chỉ quy tắc có độ ưu tiên cao nhất được áp dụng.</p>
        </div>
        <div className="pricing-section-actions">
          <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
            Thêm quy tắc
          </button>
        </div>
      </div>

      {actionError && (
        <p className="form-banner" role="alert">
          {actionError}
        </p>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="table-wrap" aria-busy={loading}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Loại</th>
                <th>Điều kiện</th>
                <th>Mức</th>
                <th>Ưu tiên</th>
                <th>Hiệu lực</th>
                <th>Trạng thái</th>
                <th className="col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && rules.length === 0 && (
                <tr>
                  <td colSpan={8} className="table-note">
                    Chưa có quy tắc giá nào.
                  </td>
                </tr>
              )}
              {!loading &&
                rules.map((r) => (
                  <tr key={r.id}>
                    <td className="cell-title">{r.ruleName}</td>
                    <td>{RULE_TYPE_LABELS[r.ruleType]}</td>
                    <td>{describeCondition(r)}</td>
                    <td>
                      {describeAdjustment(r, formatPrice)}{' '}
                      <span className="admin-muted">({isDiscountRule(r) ? 'giảm' : 'phụ thu'})</span>
                    </td>
                    <td>{r.priority}</td>
                    <td>{describeEffective(r)}</td>
                    <td>
                      <span className={`status-badge ${r.active ? 'status-ACTIVE' : 'status-ARCHIVED'}`}>
                        {r.active ? 'Đang bật' : 'Đã tắt'}
                      </span>
                    </td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(r)}>
                        Sửa
                      </button>
                      {r.active ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm danger"
                          onClick={() => setDisabling(r)}
                          disabled={busy}
                        >
                          Tắt
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => changeStatus(r, true)}
                          disabled={busy}
                        >
                          Bật
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="admin-muted">
        Quy tắc theo loại khách hiện chỉ dùng trong máy tính giá, sẽ áp vào đặt vé khi có trang thanh toán.
      </p>

      {editing && (
        <PricingRuleFormModal
          rule={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null)
            showToast(message)
            reload()
          }}
        />
      )}

      {disabling && (
        <ConfirmDialog
          title="Tắt quy tắc giá"
          message={`Tắt quy tắc "${disabling.ruleName}"? Các lượt đặt vé mới, kể cả của suất chiếu đã tạo, sẽ không còn áp dụng quy tắc này.`}
          confirmLabel="Tắt quy tắc"
          busy={busy}
          onCancel={() => setDisabling(null)}
          onConfirm={() => changeStatus(disabling, false)}
        />
      )}
    </section>
  )
}

const LINE_KIND_LABELS = {
  BASE: 'Giá cơ bản',
  SEAT: 'Chênh lệch loại ghế',
  SURCHARGE: 'Phụ thu',
  DISCOUNT: 'Giảm giá',
  ROUNDING: 'Làm tròn'
}

function signed(amount) {
  return amount > 0 ? `+${formatPrice(amount)}` : formatPrice(amount)
}

function EstimatorSection() {
  const [form, setForm] = useState({
    roomType: ROOM_TYPES[0],
    seatType: 'STANDARD',
    date: todayInVietnam(),
    time: '19:00',
    customerType: ''
  })
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setQuote(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.date || !form.time) {
      setError('Vui lòng chọn ngày và giờ.')
      return
    }
    setBusy(true)
    setError('')
    try {
      setQuote(await estimatePrice({ ...form, customerType: form.customerType || null }))
    } catch (err) {
      setError(err.message)
      setQuote(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="pricing-section" aria-labelledby="pricing-estimate-title">
      <div className="pricing-section-head">
        <div>
          <h2 id="pricing-estimate-title">Máy tính giá</h2>
          <p className="admin-muted">Thử một trường hợp cụ thể để xem giá cuối cùng và cách tính.</p>
        </div>
      </div>

      <form className="estimator" onSubmit={submit} noValidate>
        <label className="fld">
          <span>Định dạng</span>
          <select value={form.roomType} onChange={(e) => set('roomType', e.target.value)}>
            {ROOM_TYPES.map((r) => (
              <option key={r} value={r}>
                {ROOM_TYPE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span>Loại ghế</span>
          <select value={form.seatType} onChange={(e) => set('seatType', e.target.value)}>
            {SEAT_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="fld">
          <span>Ngày</span>
          <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
        </label>
        <label className="fld">
          <span>Giờ</span>
          <input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} />
        </label>
        <label className="fld">
          <span>Loại khách</span>
          <select value={form.customerType} onChange={(e) => set('customerType', e.target.value)}>
            <option value="">Khách thường</option>
            {Object.entries(CUSTOMER_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="estimator-submit">
          <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
            {busy ? 'Đang tính...' : 'Tính giá'}
          </button>
        </div>
      </form>

      {error && (
        <p className="form-banner" role="alert">
          {error}
        </p>
      )}

      {quote && (
        <div className="estimate-result" aria-live="polite">
          <p className="estimate-final">
            Giá cuối cùng: <strong>{formatPrice(quote.finalPrice)}</strong>
          </p>
          <ul className="estimate-lines">
            {quote.lines.map((line, i) => (
              <li key={`${line.kind}-${line.ruleId ?? i}`}>
                <span>{line.ruleId ? line.label : LINE_KIND_LABELS[line.kind] || line.kind}</span>
                <span>{line.kind === 'BASE' ? formatPrice(line.amount) : signed(line.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

export function AdminPricingRulesPage() {
  const [toastMessage, showToast] = useToast()

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Bảng giá</h1>
          <p className="admin-muted">Giá cơ bản theo định dạng phòng, loại ghế và các quy tắc phụ thu, giảm giá.</p>
        </div>
      </div>

      <BaseMatrixSection showToast={showToast} />
      <RulesSection showToast={showToast} />
      <EstimatorSection />

      <Toast message={toastMessage} />
    </div>
  )
}
