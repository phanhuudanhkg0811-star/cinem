import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './Icons'
import { CINEMAS } from '../../services/mockData'
import { useQuery } from '../../hooks/useQuery'
import { searchMovies } from '../../services/catalogService'
import { formatReleaseDate, posterOf } from '../../utils/movie'

const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')

const TABBABLE = 'a[href], button, input, select, textarea, [tabindex]'

function dialogTabStops(dialog) {
  return Array.from(dialog.querySelectorAll(TABBABLE)).filter(
    (element) => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]')
  )
}

export function SearchModal({ isOpen, onClose, onSelectCinema }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [kbIdx, setKbIdx] = useState(-1)
  const inputRef = useRef(null)
  const dialogRef = useRef(null)

  useLayoutEffect(() => {
    if (!isOpen || !dialogRef.current) return
    const dialog = dialogRef.current
    const activeElement = document.activeElement
    const opener = activeElement instanceof HTMLElement && activeElement !== document.body
      ? activeElement
      : document.querySelector('button.search-trigger')
    inputRef.current?.focus()

    const keepFocusInDialog = (event) => {
      if (!dialog.contains(event.target)) inputRef.current?.focus()
    }
    document.addEventListener('focusin', keepFocusInDialog)
    return () => {
      document.removeEventListener('focusin', keepFocusInDialog)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [isOpen])

  // 250 ms debounce before hitting the API.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])

  const fetcher = useCallback(
    () => searchMovies({ query: debounced, limit: 6 }),
    [debounced]
  )
  const { data, error, loading } = useQuery(fetcher, { enabled: isOpen })

  if (!isOpen) return null

  const q = norm(query.trim())
  const matchedMovies = data?.items ?? []

  const matchedCinemas = CINEMAS.filter(
    (c) => !q || norm(c.name + ' ' + c.addr).includes(q)
  )

  const allItems = [
    ...matchedMovies.map((m) => ({ type: 'movie', data: m })),
    ...matchedCinemas.map((c) => ({ type: 'cinema', data: c }))
  ]

  const openMovie = (m) => navigate(`/movies/${m.id}`)

  const handleClose = () => {
    setQuery('')
    setKbIdx(-1)
    onClose()
  }

  const handleKeyDown = (e) => {
    if (allItems.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setKbIdx((prev) => (prev + 1) % allItems.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setKbIdx((prev) => (prev - 1 + allItems.length) % allItems.length)
    } else if (e.key === 'Enter' && kbIdx >= 0 && kbIdx < allItems.length) {
      e.preventDefault()
      const item = allItems[kbIdx]
      if (item.type === 'movie') {
        openMovie(item.data)
      } else {
        onSelectCinema(item.data)
      }
      handleClose()
    }
  }

  const handleDialogKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      handleClose()
    }
    if (event.key !== 'Tab') return
    const tabStops = dialogTabStops(event.currentTarget)
    if (!tabStops.length) {
      event.preventDefault()
      return
    }
    const first = tabStops[0]
    const last = tabStops[tabStops.length - 1]
    const active = document.activeElement
    if (!tabStops.includes(active) || (event.shiftKey ? active === first : active === last)) {
      event.preventDefault()
      const destination = event.shiftKey ? last : first
      destination.focus()
    }
  }

  return (
    <div
      ref={dialogRef}
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm phim"
      onKeyDown={handleDialogKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="search-panel">
        <div className="search-input">
          <Icon name="search" />
          <input
            ref={inputRef}
            aria-label="Tìm phim hoặc địa điểm rạp"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setKbIdx(-1)
            }}
            onKeyDown={handleKeyDown}
            placeholder="Tìm tên phim, thể loại (VD: Dune, Conan, 2D, IMAX)..."
            autoComplete="off"
          />
          <button className="icon-btn" onClick={handleClose} aria-label="Đóng">
            <Icon name="x" />
          </button>
        </div>

        <div className="search-results">
          {error && (
            <div className="sr-empty" role="alert">
              Không tải được danh sách phim: {error.message}
            </div>
          )}
          {!error && loading && matchedMovies.length === 0 && (
            <div className="sr-empty">Đang tìm phim...</div>
          )}
          {!error && !loading && allItems.length === 0 ? (
            <div className="sr-empty">
              Không tìm thấy kết quả khớp với &ldquo;{query}&rdquo;. Thử từ khóa ngắn hơn, ví dụ &ldquo;dune&rdquo;.
            </div>
          ) : (
            <>
              {matchedMovies.length > 0 && (
                <>
                  <div className="sr-group">Phim</div>
                  {matchedMovies.map((m, i) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`sr-item ${kbIdx === i ? 'kb' : ''}`}
                      onClick={() => {
                        openMovie(m)
                        handleClose()
                      }}
                    >
                      <img src={posterOf(m)} alt="" />
                      <span>
                        <strong>{m.title}</strong>
                        <small>
                          {m.status === 'NOW_SHOWING'
                            ? 'Đang chiếu'
                            : `Khởi chiếu ${formatReleaseDate(m.releaseDate)}`}
                          , {m.durationMinutes} phút
                        </small>
                      </span>
                    </button>
                  ))}
                </>
              )}

              {matchedCinemas.length > 0 && (
                <>
                  <div className="sr-group">Địa điểm rạp</div>
                  {matchedCinemas.map((c, i) => {
                    const itemIndex = matchedMovies.length + i
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`sr-item ${kbIdx === itemIndex ? 'kb' : ''}`}
                        onClick={() => {
                          onSelectCinema(c)
                          handleClose()
                        }}
                      >
                        <span className="pin">
                          <Icon name="pin" />
                        </span>
                        <span>
                          <strong>{c.name}</strong>
                          <small>{c.addr}</small>
                        </span>
                      </button>
                    )
                  })}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
