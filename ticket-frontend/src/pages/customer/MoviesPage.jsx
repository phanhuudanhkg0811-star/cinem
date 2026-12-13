import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { Icon } from '../../components/common/Icons'
import { CustomerLayout } from '../../components/layout/CustomerLayout'
import { Toast } from '../../components/common/Toast'
import { ErrorState, SkeletonGrid } from '../../components/common/StateViews'
import { Pagination } from '../../components/common/Pagination'
import { MovieCard } from '../../components/movie/MovieCard'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { getGenres, getRecommendedMovies, searchMovies } from '../../services/catalogService'
import { FORMATS } from '../../utils/movie'
import '../../styles/catalog.css'

const PAGE_SIZE = 12
const STATUS_FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'NOW_SHOWING', label: 'Đang chiếu' },
  { value: 'COMING_SOON', label: 'Sắp chiếu' }
]

function setKeyword(params, keyword) {
  if (keyword) params.set('q', keyword)
  else params.delete('q')
  params.delete('page')
}

export function MoviesPage() {
  const { key: locationKey } = useLocation()
  const [params, setParams] = useSearchParams()
  const [toastMessage, showToast] = useToast()

  const status = STATUS_FILTERS.some((t) => t.value === params.get('status')) ? params.get('status') : ''
  const q = params.get('q') || ''
  const genreId = params.get('genreId') || ''
  const format = FORMATS.includes(params.get('format')) ? params.get('format') : ''
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1)

  // A draft belongs only to the navigation entry it was typed in. POP must not
  // revive it and overwrite the URL restored by browser back/forward.
  const [draft, setDraft] = useState({ key: locationKey, text: null })
  if (draft.key !== locationKey) {
    // Discard an uncommitted draft even if Forward later revisits that entry.
    setDraft({ key: locationKey, text: null })
  }
  const text = draft.key === locationKey ? draft.text ?? q : q
  const queryTimer = useRef(null)

  useLayoutEffect(() => {
    const keyword = text.trim()
    if (draft.key !== locationKey || keyword === q) return

    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params)
      setKeyword(next, keyword)
      setParams(next, { replace: true })
    }, 400)
    queryTimer.current = timer
    return () => window.clearTimeout(timer)
  }, [draft, locationKey, params, q, setParams, text])

  const setFilter = (key, value) => {
    window.clearTimeout(queryTimer.current)
    const next = new URLSearchParams(params)
    const keyword = text.trim()
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    if (keyword !== q) setKeyword(next, keyword)
    if (next.toString() !== params.toString()) setParams(next)
  }

  const fetcher = useCallback(
    () => searchMovies({ status, query: q, genreId, format, page, limit: PAGE_SIZE }),
    [status, q, genreId, format, page]
  )
  const { data, error, loading, reload } = useQuery(fetcher)

  const genresFetcher = useCallback(() => getGenres(), [])
  const { data: genres } = useQuery(genresFetcher)

  const items = data?.items ?? []
  const noResults = !loading && !error && items.length === 0

  const recommendedFetcher = useCallback(() => getRecommendedMovies(4), [])
  const { data: recommended } = useQuery(recommendedFetcher, { enabled: noResults })

  return (
    <CustomerLayout onAddOrder={showToast}>
      <div className="wrap catalog-page">
        <header className="catalog-head">
          <h1 className="sec-title">Phim</h1>
          <p className="sec-sub">Tìm phim theo tên, thể loại hoặc định dạng chiếu.</p>
        </header>

        <div className="filters">
          <div className="filter-search">
            <Icon name="search" />
            <input
              type="search"
              value={text}
              onChange={(e) => setDraft({ key: locationKey, text: e.target.value })}
              placeholder="Nhập tên phim..."
              aria-label="Tìm theo tên phim"
              autoComplete="off"
            />
          </div>

          <div className="chip-row" role="group" aria-label="Lọc theo trạng thái phim">
            {STATUS_FILTERS.map((t) => (
              <button
                key={t.value || 'all'}
                type="button"
                aria-pressed={status === t.value}
                className={`chip ${status === t.value ? 'active' : ''}`}
                onClick={() => setFilter('status', t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="chip-row" aria-label="Thể loại">
            <button
              type="button"
              className={`chip ${genreId === '' ? 'active' : ''}`}
              aria-pressed={genreId === ''}
              onClick={() => setFilter('genreId', '')}
            >
              Mọi thể loại
            </button>
            {(genres ?? []).map((g) => (
              <button
                key={g.id}
                type="button"
                className={`chip ${genreId === String(g.id) ? 'active' : ''}`}
                aria-pressed={genreId === String(g.id)}
                onClick={() => setFilter('genreId', String(g.id))}
              >
                {g.name}
              </button>
            ))}
          </div>

          <div className="chip-row" aria-label="Định dạng">
            <button
              type="button"
              className={`chip ${format === '' ? 'active' : ''}`}
              aria-pressed={format === ''}
              onClick={() => setFilter('format', '')}
            >
              Mọi định dạng
            </button>
            {FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                className={`chip ${format === f ? 'active' : ''}`}
                aria-pressed={format === f}
                onClick={() => setFilter('format', f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <SkeletonGrid count={PAGE_SIZE} />
        ) : noResults ? (
          <>
            <div className="state-box">
              <p>Không tìm thấy phim phù hợp. Mời bạn xem các phim đang chiếu nổi bật bên dưới.</p>
            </div>
            {recommended && recommended.length > 0 && (
              <div className="movie-grid recommended">
                {recommended.map((m) => (
                  <MovieCard key={m.id} movie={m} />
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <p className="result-count">{data.totalItems} phim</p>
            <div className="movie-grid">
              {items.map((m) => (
                <MovieCard key={m.id} movie={m} />
              ))}
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onChange={(p) => {
                setFilter('page', String(p))
                window.scrollTo({ top: 0 })
              }}
            />
          </>
        )}
      </div>
      <Toast message={toastMessage} />
    </CustomerLayout>
  )
}
