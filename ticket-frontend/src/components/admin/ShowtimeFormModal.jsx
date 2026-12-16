import { LocalDateField } from './LocalDateField'
import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../common/Icons'
import { useQuery } from '../../hooks/useQuery'
import { createShowtime, manageMovies } from '../../services/catalogService'
import { getBaseMatrix } from '../../services/pricingService'
import { formatTime } from '../../utils/movie'
import { BUFFER_MINUTES, toInstantMs } from '../../utils/schedule'
import '../../styles/admin.css'

const DEFAULT_BASE_PRICE = 90000
const KNOWN_FIELDS = ['movieId', 'roomId', 'date', 'startTime', 'basePrice']

// "HH:mm" for an epoch ms in Vietnam time, marking times that fall on the next day.
function describe(ms, date) {
  const nextDay = toInstantMs(date, '00:00') + 864e5
  return `${formatTime(new Date(ms).toISOString())}${ms >= nextDay ? ' (hôm sau)' : ''}`
}

export function ShowtimeFormModal({ date, rooms, onClose, onSaved }) {
  const activeRooms = rooms.filter((r) => r.status === 'ACTIVE')
  const [form, setForm] = useState({
    date,
    roomId: activeRooms[0] ? String(activeRooms[0].id) : '',
    startTime: '10:00'
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [busy, setBusy] = useState(false)
  // Null until the admin types a price; until then the price follows the selected room's base matrix.
  const [customPrice, setCustomPrice] = useState(null)
  const [movie, setMovie] = useState(null)
  const [movieSearch, setMovieSearch] = useState('')
  const [query, setQuery] = useState('')

  // A matrix that fails to load is ignored: the default price stays and the form still works.
  const matrixFetcher = useCallback(() => getBaseMatrix().catch(() => null), [])
  const { data: matrix } = useQuery(matrixFetcher)

  const standardPriceFor = (roomId) => {
    const roomType = activeRooms.find((r) => String(r.id) === String(roomId))?.roomType
    return matrix?.cells?.find((c) => c.roomType === roomType && c.seatType === 'STANDARD')?.amount
  }

  const basePrice = customPrice ?? String(standardPriceFor(form.roomId) ?? DEFAULT_BASE_PRICE)

  const moviesFetcher = useCallback(() => manageMovies({ page: 1, limit: 50, query }), [query])
  const { data: movieData, error: movieError, loading: moviesLoading } = useQuery(moviesFetcher)
  const movies = (movieData?.items ?? []).filter((m) => m.status !== 'ARCHIVED')
  const movieOptions = movie && !movies.some((item) => item.id === movie.id) ? [movie, ...movies] : movies

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(movieSearch.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [movieSearch])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const startMs = form.date && form.startTime ? toInstantMs(form.date, form.startTime) : NaN
  const beyondClosing =
    movie &&
    startMs + (movie.durationMinutes + BUFFER_MINUTES) * 60000 >
      toInstantMs(form.date, '00:00') + 25 * 3600000
  const preview =
    movie && Number.isFinite(startMs)
      ? {
          end: describe(startMs + movie.durationMinutes * 60000, form.date),
          blocked: describe(startMs + (movie.durationMinutes + BUFFER_MINUTES) * 60000, form.date)
        }
      : null

  const submit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError('')
    const errors = {}
    if (!form.date) errors.date = 'Vui lòng chọn ngày.'
    if (!form.roomId) errors.roomId = 'Vui lòng chọn phòng.'
    if (!movie) errors.movieId = 'Vui lòng chọn phim.'
    if (!form.startTime) errors.startTime = 'Vui lòng chọn giờ bắt đầu.'
    if (!basePrice || Number(basePrice) <= 0) errors.basePrice = 'Giá vé phải lớn hơn 0.'
    if (Object.keys(errors).length) {
      setFieldErrors(errors)
      return
    }
    setBusy(true)
    try {
      await createShowtime({
        movieId: Number(movie.id),
        roomId: Number(form.roomId),
        date: form.date,
        startTime: form.startTime,
        basePrice: Number(basePrice)
      })
      onSaved(form.date)
    } catch (err) {
      // Values stay in the form; 409 conflicts are shown here as the general message.
      if (err.status === 400 && err.data && typeof err.data === 'object') {
        const mapped = {}
        const extra = []
        Object.entries(err.data).forEach(([key, msg]) => {
          if (KNOWN_FIELDS.includes(key)) mapped[key] = msg
          else extra.push(String(msg))
        })
        setFieldErrors(mapped)
        setGeneralError(extra.join(' ') || (Object.keys(mapped).length ? '' : err.message))
      } else {
        setGeneralError(err.message)
      }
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
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label="Thêm suất chiếu">
      <div className="modal showtime-modal">
        <button type="button" className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>Thêm suất chiếu</h3>

        <form onSubmit={submit} noValidate className="movie-form">
          {generalError && (
            <p className="form-banner" role="alert">
              {generalError}
            </p>
          )}
          {movieError && (
            <p className="form-banner" role="alert">
              Không tải được danh sách phim: {movieError.message}
            </p>
          )}

          <label className="fld span-2">
            <span>Tìm phim theo tên</span>
            <input type="search" value={movieSearch} onChange={(e) => setMovieSearch(e.target.value)} />
          </label>

          <label className="fld span-2">
            <span>Phim *</span>
            <select
              value={movie ? String(movie.id) : ''}
              onChange={(e) =>
                setMovie(movieOptions.find((item) => String(item.id) === e.target.value) ?? null)
              }
            >
              <option value="">-- Chọn phim --</option>
              {movieOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.durationMinutes} phút)
                </option>
              ))}
            </select>
            {moviesLoading && <small role="status">Đang tìm phim…</small>}
            {!moviesLoading && !movieError && query && movies.length === 0 && (
              <small role="status">Không có phim khớp với tên đã nhập.</small>
            )}
            {err('movieId')}
          </label>

          <label className="fld">
            <span>Phòng chiếu *</span>
            <select value={form.roomId} onChange={(e) => set('roomId', e.target.value)}>
              <option value="">-- Chọn phòng --</option>
              {activeRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name.includes(r.format) ? r.name : `${r.name} (${r.format})`}
                </option>
              ))}
            </select>
            {err('roomId')}
          </label>

          <label className="fld">
            <span>Giá vé cơ bản (đ) *</span>
            <input
              type="number"
              min={1000}
              step={1000}
              value={basePrice}
              onChange={(e) => setCustomPrice(e.target.value)}
            />
            {err('basePrice')}
          </label>

          <label className="fld">
            <span>Ngày chiếu *</span>
            <LocalDateField type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
            {err('date')}
          </label>

          <label className="fld">
            <span>Giờ bắt đầu *</span>
            <LocalDateField
              type="time"
              value={form.startTime}
              onChange={(e) => set('startTime', e.target.value)}
            />
            {err('startTime')}
          </label>

          <dl className="span-2 showtime-preview showtime-form-times" aria-live="polite">
            <div>
              <dt>Kết thúc phim</dt>
              <dd>{preview?.end ?? '—'}</dd>
            </div>
            <div>
              <dt>Dọn phòng xong</dt>
              <dd>{preview?.blocked ?? '—'}</dd>
            </div>
          </dl>
          {beyondClosing && (
            <p className="span-2 form-banner" role="status">
              Cần dọn xong trước hoặc lúc 01:00 hôm sau.
            </p>
          )}

          <div className="modal-actions span-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
              {busy ? 'Đang lưu...' : 'Thêm suất chiếu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
