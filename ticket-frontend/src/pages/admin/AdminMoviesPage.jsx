import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { Pagination } from '../../components/common/Pagination'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { MovieFormModal } from '../../components/admin/MovieFormModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import {
  archiveMovie,
  changeMovieStatus,
  getGenres,
  manageMovies
} from '../../services/catalogService'
import { FORMATS, formatReleaseDate, posterOf, STATUS_LABELS } from '../../utils/movie'
import '../../styles/admin.css'

const PAGE_SIZE = 10

export function AdminMoviesPage() {
  const [toastMessage, showToast] = useToast()
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [genreId, setGenreId] = useState('')
  const [format, setFormat] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])
  const [bulkStatus, setBulkStatus] = useState('NOW_SHOWING')
  const [editing, setEditing] = useState(null) // null | 'new' | movie
  const [archiving, setArchiving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(text.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [text])

  const fetcher = useCallback(
    () => manageMovies({ status, query, genreId, format, page, limit: PAGE_SIZE }),
    [status, query, genreId, format, page]
  )
  const { data, error, loading, reload } = useQuery(fetcher)

  const genresFetcher = useCallback(() => getGenres(), [])
  const { data: genres } = useQuery(genresFetcher)

  const items = data?.items ?? []
  const allSelected = items.length > 0 && items.every((m) => selected.includes(m.id))

  const changeFilter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
    setSelected([])
  }

  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const toggleAll = () =>
    setSelected(allSelected ? [] : items.map((m) => m.id))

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
        <div>
          <h1>Quản lý phim</h1>
          <p className="admin-muted">Thêm, sửa, đổi trạng thái và lưu trữ phim trong danh mục.</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
          Thêm phim
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="filter-search">
          <Icon name="search" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tìm theo tên phim..."
            aria-label="Tìm theo tên phim"
          />
        </div>
        <select value={status} onChange={changeFilter(setStatus)} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select value={genreId} onChange={changeFilter(setGenreId)} aria-label="Lọc theo thể loại">
          <option value="">Mọi thể loại</option>
          {(genres ?? []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select value={format} onChange={changeFilter(setFormat)} aria-label="Lọc theo định dạng">
          <option value="">Mọi định dạng</option>
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {selected.length > 0 && (
        <div className="bulk-bar" role="region" aria-label="Thao tác hàng loạt">
          <span>Đã chọn {selected.length} phim</span>
          <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} aria-label="Trạng thái mới">
            <option value="NOW_SHOWING">Đang chiếu</option>
            <option value="COMING_SOON">Sắp chiếu</option>
          </select>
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
        <div className="table-wrap" aria-busy={loading}>
          <table className="admin-table">
            <thead>
              <tr>
                <th className="col-check">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Chọn tất cả phim trong trang"
                    disabled={items.length === 0}
                  />
                </th>
                <th>Poster</th>
                <th>Tên phim</th>
                <th>Thể loại</th>
                <th>Thời lượng</th>
                <th>Khởi chiếu</th>
                <th>Định dạng</th>
                <th>Trạng thái</th>
                <th className="col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={9} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={9} className="table-note">
                    Không có phim nào khớp với bộ lọc.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((m) => (
                  <tr key={m.id}>
                    <td className="col-check">
                      <input
                        type="checkbox"
                        checked={selected.includes(m.id)}
                        onChange={() => toggleRow(m.id)}
                        aria-label={`Chọn ${m.title}`}
                      />
                    </td>
                    <td>
                      <img className="thumb" src={posterOf(m)} alt="" loading="lazy" />
                    </td>
                    <td className="cell-title">{m.title}</td>
                    <td>{(m.genres || []).map((g) => g.name).join(', ')}</td>
                    <td>{m.durationMinutes} phút</td>
                    <td>{formatReleaseDate(m.releaseDate)}</td>
                    <td>{(m.formats || []).join(', ')}</td>
                    <td>
                      <span className={`status-badge status-${m.status}`}>{STATUS_LABELS[m.status]}</span>
                    </td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(m)}>
                        Sửa
                      </button>
                      {m.status !== 'ARCHIVED' && (
                        <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => setArchiving(m)}>
                          Lưu trữ
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}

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
