import { useState, useEffect, useRef } from 'react'
import { Icon } from './Icons'
import { MOVIES, CINEMAS, fmtDate } from '../../services/mockData'

export function SearchModal({ isOpen, onClose, onSelectMovie, onSelectCinema }) {
  const [query, setQuery] = useState('')
  const [kbIdx, setKbIdx] = useState(-1)
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')

  const q = norm(query.trim())

  const matchedMovies = MOVIES.filter(
    (m) => !q || norm(m.title).includes(q) || m.genres.some((g) => norm(g).includes(q))
  )

  const matchedCinemas = CINEMAS.filter(
    (c) => !q || norm(c.name + ' ' + c.addr).includes(q)
  )

  const allItems = [
    ...matchedMovies.map((m) => ({ type: 'movie', data: m })),
    ...matchedCinemas.map((c) => ({ type: 'cinema', data: c }))
  ]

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
        onSelectMovie(item.data)
      } else {
        onSelectCinema(item.data)
      }
      handleClose()
    }
  }

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm phim"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="search-panel">
        <div className="search-input">
          <Icon name="search" />
          <input
            ref={inputRef}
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
          {allItems.length === 0 ? (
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
                        onSelectMovie(m)
                        handleClose()
                      }}
                    >
                      <img src={m.poster.replace('w=600', 'w=120')} alt="" />
                      <span>
                        <strong>{m.title}</strong>
                        <small>
                          {m.status === 'NOW_SHOWING'
                            ? 'Đang chiếu'
                            : `Khởi chiếu ${fmtDate(new Date(m.release), { day: '2-digit', month: '2-digit' })}`}
                          , {m.duration} phút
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
