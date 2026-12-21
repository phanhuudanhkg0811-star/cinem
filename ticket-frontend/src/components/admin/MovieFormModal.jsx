import { useEffect, useState } from 'react'
import { Icon } from '../common/Icons'
import { CustomSelect } from '../common/CustomSelect'
import { ConfirmDialog } from './ConfirmDialog'
import { createMovie, updateMovie } from '../../services/catalogService'
import { AGE_RATINGS, FORMATS } from '../../utils/movie'
import '../../styles/admin.css'

const KNOWN_FIELDS = [
  'title', 'synopsis', 'durationMinutes', 'releaseDate', 'genreIds', 'formats', 'ageRating',
  'language', 'subtitle', 'director', 'castMembers', 'posterUrl', 'backdropUrl', 'trailerUrl', 'status'
]

const AGE_RATING_OPTIONS = AGE_RATINGS.map((a) => ({ value: a, label: a }))
const INITIAL_STATUS_OPTIONS = [
  { value: 'COMING_SOON', label: 'Sắp chiếu' },
  { value: 'NOW_SHOWING', label: 'Đang chiếu' }
]

function initialForm(movie) {
  return {
    title: movie?.title ?? '',
    synopsis: movie?.synopsis ?? '',
    durationMinutes: movie?.durationMinutes ?? '',
    releaseDate: movie?.releaseDate ? String(movie.releaseDate).slice(0, 10) : '',
    genreIds: (movie?.genres ?? []).map((g) => g.id),
    formats: movie?.formats ?? ['2D'],
    ageRating: movie?.ageRating ?? 'P',
    language: movie?.language ?? '',
    subtitle: movie?.subtitle ?? '',
    director: movie?.director ?? '',
    castMembers: movie?.castMembers ?? '',
    posterUrl: movie?.posterUrl ?? '',
    backdropUrl: movie?.backdropUrl ?? '',
    trailerUrl: movie?.trailerUrl ?? '',
    status: movie?.status ?? 'COMING_SOON'
  }
}

const blankToNull = (v) => {
  const t = String(v ?? '').trim()
  return t === '' ? null : t
}

function toBody(f, isEdit) {
  const body = {
    title: f.title.trim(),
    synopsis: blankToNull(f.synopsis),
    durationMinutes: f.durationMinutes === '' ? null : Number(f.durationMinutes),
    releaseDate: f.releaseDate || null,
    genreIds: f.genreIds,
    formats: f.formats,
    ageRating: f.ageRating,
    language: blankToNull(f.language),
    subtitle: blankToNull(f.subtitle),
    director: blankToNull(f.director),
    castMembers: blankToNull(f.castMembers),
    posterUrl: blankToNull(f.posterUrl),
    backdropUrl: blankToNull(f.backdropUrl),
    trailerUrl: blankToNull(f.trailerUrl)
  }
  // `status` is only used on create.
  if (!isEdit) body.status = f.status
  return body
}

export function MovieFormModal({ movie, genres, onClose, onSaved }) {
  const isEdit = Boolean(movie)
  const [form, setForm] = useState(() => initialForm(movie))
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmMessage, setConfirmMessage] = useState('')

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !confirmMessage) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, confirmMessage])

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const toggle = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((x) => x !== value) : [...prev[key], value]
    }))

  const submit = async (confirmDurationChange) => {
    setBusy(true)
    setFieldErrors({})
    setGeneralError('')
    try {
      const body = toBody(form, isEdit)
      if (isEdit) await updateMovie(movie.id, body, confirmDurationChange)
      else await createMovie(body)
      onSaved(isEdit ? 'Đã cập nhật phim.' : 'Đã thêm phim mới.')
    } catch (err) {
      if (err.status === 400 && err.data && typeof err.data === 'object') {
        const mapped = {}
        const extra = []
        Object.entries(err.data).forEach(([key, msg]) => {
          const base = key.replace(/\[.*$/, '').split('.')[0]
          if (KNOWN_FIELDS.includes(base)) mapped[base] = mapped[base] ? `${mapped[base]} ${msg}` : msg
          else extra.push(String(msg))
        })
        setFieldErrors(mapped)
        setGeneralError(extra.join(' ') || (Object.keys(mapped).length ? '' : err.message))
      } else if (isEdit && err.status === 409 && err.message.includes('suất chiếu sắp tới')) {
        // Duration change affects upcoming showtimes: ask before resending with confirmation.
        setConfirmMessage(err.message)
      } else {
        setGeneralError(err.message)
      }
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    submit(false)
  }

  const err = (key) =>
    fieldErrors[key] ? (
      <span className="fld-error" role="alert">
        {fieldErrors[key]}
      </span>
    ) : null

  return (
    <div className="overlay open admin-overlay" role="dialog" aria-modal="true" aria-label={isEdit ? 'Sửa phim' : 'Thêm phim'}>
      <div className="modal movie-modal">
        <button type="button" className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <Icon name="x" />
        </button>
        <h3>{isEdit ? 'Sửa phim' : 'Thêm phim'}</h3>

        <form onSubmit={handleSubmit} noValidate className="movie-form">
          {generalError && (
            <p className="form-banner" role="alert">
              {generalError}
            </p>
          )}

          <label className="fld span-2">
            <span>Tên phim *</span>
            <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={255} />
            {err('title')}
          </label>

          <label className="fld span-2">
            <span>Nội dung phim</span>
            <textarea rows={4} value={form.synopsis} onChange={(e) => set('synopsis', e.target.value)} />
            {err('synopsis')}
          </label>

          <label className="fld">
            <span>Thời lượng (phút) *</span>
            <input
              type="number"
              min={1}
              max={300}
              value={form.durationMinutes}
              onChange={(e) => set('durationMinutes', e.target.value)}
            />
            {err('durationMinutes')}
          </label>

          <label className="fld">
            <span>Ngày khởi chiếu *</span>
            <input type="date" value={form.releaseDate} onChange={(e) => set('releaseDate', e.target.value)} />
            {err('releaseDate')}
          </label>

          <div className="fld">
            <span>Độ tuổi *</span>
            <CustomSelect
              value={form.ageRating}
              onChange={(val) => set('ageRating', val)}
              options={AGE_RATING_OPTIONS}
              ariaLabel="Độ tuổi"
              showSublabelInTrigger={false}
            />
            {err('ageRating')}
          </div>

          {!isEdit && (
            <div className="fld">
              <span>Trạng thái ban đầu</span>
              <CustomSelect
                value={form.status}
                onChange={(val) => set('status', val)}
                options={INITIAL_STATUS_OPTIONS}
                ariaLabel="Trạng thái ban đầu"
                showSublabelInTrigger={false}
              />
              {err('status')}
            </div>
          )}

          <fieldset className="fld span-2">
            <legend>Thể loại *</legend>
            <div className="chip-row">
              {genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${form.genreIds.includes(g.id) ? 'active' : ''}`}
                  aria-pressed={form.genreIds.includes(g.id)}
                  onClick={() => toggle('genreIds', g.id)}
                >
                  {g.name}
                </button>
              ))}
              {genres.length === 0 && <span className="admin-muted">Chưa có thể loại nào.</span>}
            </div>
            {err('genreIds')}
          </fieldset>

          <fieldset className="fld span-2">
            <legend>Định dạng chiếu *</legend>
            <div className="chip-row">
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip ${form.formats.includes(f) ? 'active' : ''}`}
                  aria-pressed={form.formats.includes(f)}
                  onClick={() => toggle('formats', f)}
                >
                  {f}
                </button>
              ))}
            </div>
            {err('formats')}
          </fieldset>

          <label className="fld">
            <span>Đạo diễn</span>
            <input value={form.director} onChange={(e) => set('director', e.target.value)} maxLength={255} />
            {err('director')}
          </label>

          <label className="fld">
            <span>Diễn viên</span>
            <input value={form.castMembers} onChange={(e) => set('castMembers', e.target.value)} />
            {err('castMembers')}
          </label>

          <label className="fld">
            <span>Ngôn ngữ</span>
            <input value={form.language} onChange={(e) => set('language', e.target.value)} maxLength={50} />
            {err('language')}
          </label>

          <label className="fld">
            <span>Phụ đề</span>
            <input value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} maxLength={50} />
            {err('subtitle')}
          </label>

          <label className="fld span-2">
            <span>Liên kết poster</span>
            <input type="url" value={form.posterUrl} onChange={(e) => set('posterUrl', e.target.value)} placeholder="https://..." />
            {err('posterUrl')}
          </label>

          <label className="fld span-2">
            <span>Liên kết ảnh nền</span>
            <input type="url" value={form.backdropUrl} onChange={(e) => set('backdropUrl', e.target.value)} placeholder="https://..." />
            {err('backdropUrl')}
          </label>

          <label className="fld span-2">
            <span>Liên kết trailer (YouTube)</span>
            <input type="url" value={form.trailerUrl} onChange={(e) => set('trailerUrl', e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
            {err('trailerUrl')}
          </label>

          <div className="modal-actions span-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>
              Hủy
            </button>
            <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
              {busy ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm phim'}
            </button>
          </div>
        </form>
      </div>

      {confirmMessage && (
        <ConfirmDialog
          title="Đổi thời lượng phim"
          message={confirmMessage}
          confirmLabel="Vẫn lưu"
          busy={busy}
          onCancel={() => setConfirmMessage('')}
          onConfirm={async () => {
            setConfirmMessage('')
            await submit(true)
          }}
        />
      )}
    </div>
  )
}
