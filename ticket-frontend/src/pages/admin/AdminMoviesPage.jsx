import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Archive, SlidersHorizontal } from 'lucide-react'
import { Icon } from '../../components/common/Icons'
import { CustomSelect } from '../../components/common/CustomSelect'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { Pagination } from '../../components/common/Pagination'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { MovieFormModal } from '../../components/admin/MovieFormModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { archiveMovie, changeMovieStatus, getGenres, manageMovies } from '../../services/catalogService'
import { FORMATS, formatReleaseDate, posterOf, STATUS_LABELS } from '../../utils/movie'
import '../../styles/admin.css'

const PAGE_SIZE = 12

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Mọi trạng thái' },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))
]

const FORMAT_FILTER_OPTIONS = [
  { value: '', label: 'Mọi định dạng' },
  ...FORMATS.map((f) => ({ value: f, label: f }))
]

const BULK_STATUS_OPTIONS = [
  { value: 'NOW_SHOWING', label: 'Đang chiếu' },
  { value: 'COMING_SOON', label: 'Sắp chiếu' }
]

export function AdminMoviesPage() {
  const [toastMessage, showToast] = useToast()
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [genreId, setGenreId] = useState('')
  const [format, setFormat] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [bulkStatus, setBulkStatus] = useState('NOW_SHOWING')
  const [editing, setEditing] = useState(null) // null | 'new' | movie
  const [archiving, setArchiving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (text.trim() === query) return
    const timer = setTimeout(() => {
      setQuery(text.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [text, query])

  const fetcher = useCallback(
    () => manageMovies({ status, query, genreId, format, page, limit: PAGE_SIZE }),
    [status, query, genreId, format, page]
  )
  const { data, error, loading, reload } = useQuery(fetcher)

  const genresFetcher = useCallback(() => getGenres(), [])
  const { data: genres } = useQuery(genresFetcher)

  const items = data?.items ?? []
  // Archived movies cannot change status, so they are never part of a bulk selection.
  const selectable = items.filter((m) => m.status !== 'ARCHIVED')
  const allSelected = selectable.length > 0 && selectable.every((m) => selected.includes(m.id))

  const genreFilterOptions = [
    { value: '', label: 'Mọi thể loại' },
    ...(genres ?? []).map((g) => ({ value: String(g.id), label: g.name }))
  ]

  const changePage = (nextPage) => {
    setPage(nextPage)
    setSelected([])
    setActionError('')
  }

  const changeFilter = (setter) => (val) => {
    setter(val)
    changePage(1)
  }

  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const toggleAll = () => setSelected(allSelected ? [] : selectable.map((m) => m.id))

  const applyBulk = async () => {
    setBusy(true)
    setActionError('')
    try {
      await changeMovieStatus(selected, bulkStatus)
      showToast(`Đã chuyển ${selected.length} phim sang "${STATUS_LABELS[bulkStatus]}".`)
      setSelected([])
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmArchive = async () => {
    setBusy(true)
    setActionError('')
    try {
      await archiveMovie(archiving.id)
      showToast(`Đã lưu trữ phim "${archiving.title}".`)
      setArchiving(null)
      setSelected((prev) => prev.filter((x) => x !== archiving.id))
      reload()
    } catch (err) {
      setArchiving(null)
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="admin-title-row">
        <h1>Phim</h1>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
          <Plus size={18} /> Thêm phim
        </button>
      </div>

      <div className="film-controls">
        <div className="studio-tabs" role="group" aria-label="Lọc theo trạng thái">
          {STATUS_FILTER_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={status === o.value}
              onClick={() => changeFilter(setStatus)(o.value)}
            >
              {o.value ? o.label : 'Tất cả'}
            </button>
          ))}
        </div>
        <div className="admin-toolbar">
          <div className="filter-search">
            <Icon name="search" />
            <input
              type="search"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setSelected([])
                setActionError('')
              }}
              placeholder="Tìm theo tên phim..."
              aria-label="Tìm theo tên phim"
            />
          </div>
          <button
            className="studio-icon"
            type="button"
            aria-expanded={filtersOpen}
            data-filtered={Boolean(genreId || format)}
            aria-label="Lọc thể loại và định dạng"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>
      {filtersOpen && (
        <div className="admin-toolbar film-filters">
          <CustomSelect
            className="admin-filter-select"
            value={genreId}
            onChange={changeFilter(setGenreId)}
            options={genreFilterOptions}
            placeholder="Mọi thể loại"
            ariaLabel="Lọc theo thể loại"
            showSublabelInTrigger={false}
          />
          <CustomSelect
            className="admin-filter-select"
            value={format}
            onChange={changeFilter(setFormat)}
            options={FORMAT_FILTER_OPTIONS}
            placeholder="Mọi định dạng"
            ariaLabel="Lọc theo định dạng"
            showSublabelInTrigger={false}
          />
        </div>
      )}
      {status !== 'ARCHIVED' && (
        <label className="film-all">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            aria-label="Chọn tất cả phim trong trang"
            disabled={!selectable.length}
          />
          Chọn tất cả trên trang
        </label>
      )}
      {selected.length > 0 && (
        <div className="bulk-bar" role="region" aria-label="Thao tác hàng loạt">
          <span>Đã chọn {selected.length} phim</span>
          <CustomSelect
            className="admin-filter-select"
            value={bulkStatus}
            onChange={setBulkStatus}
            options={BULK_STATUS_OPTIONS}
            ariaLabel="Trạng thái mới"
            showSublabelInTrigger={false}
          />
          <button type="button" className="btn btn-gold btn-sm" onClick={applyBulk} disabled={busy}>
            Đổi trạng thái
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>
            Bỏ chọn
          </button>
        </div>
      )}

      {actionError && (
        <p className="form-banner" role="alert">
          {actionError}
        </p>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="film-grid" aria-busy={loading}>
          {loading ? (
            <p>Đang tải...</p>
          ) : !items.length ? (
            <p>Không có phim nào khớp với bộ lọc.</p>
          ) : (
            items.map((m) => (
              <article key={m.id}>
                <div className="film-cover">
                  <img src={posterOf(m)} loading="lazy" alt="" />
                  {m.status !== 'ARCHIVED' && (
                    <input
                      type="checkbox"
                      aria-label={'Chọn ' + m.title}
                      checked={selected.includes(m.id)}
                      onChange={() => toggleRow(m.id)}
                    />
                  )}
                  {m.ageRating && <span>{m.ageRating}</span>}
                </div>
                <h2 title={m.title}>{m.title}</h2>
                <small>
                  {m.durationMinutes} phút · {(m.genres || []).map((g) => g.name).join(', ')}
                </small>
                <small>
                  {formatReleaseDate(m.releaseDate)} · {m.formats?.join(', ')}
                </small>
                <div className="film-actions">
                  <span className={'studio-state ' + m.status}>{STATUS_LABELS[m.status]}</span>
                  <button
                    className="studio-icon"
                    type="button"
                    title="Sửa phim"
                    aria-label={'Sửa phim ' + m.title}
                    onClick={() => setEditing(m)}
                  >
                    <Pencil size={16} />
                  </button>
                  {m.status !== 'ARCHIVED' && (
                    <button
                      className="studio-icon"
                      type="button"
                      title="Lưu trữ"
                      aria-label={'Lưu trữ ' + m.title}
                      onClick={() => setArchiving(m)}
                    >
                      <Archive size={16} />
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={changePage} />}

      {editing && (
        <MovieFormModal
          movie={editing === 'new' ? null : editing}
          genres={genres ?? []}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null)
            showToast(message)
            reload()
          }}
        />
      )}

      {archiving && (
        <ConfirmDialog
          title="Lưu trữ phim"
          message={`Phim "${archiving.title}" sẽ bị ẩn khỏi trang khách hàng. Bạn có chắc chắn không?`}
          confirmLabel="Lưu trữ"
          busy={busy}
          onCancel={() => setArchiving(null)}
          onConfirm={confirmArchive}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
