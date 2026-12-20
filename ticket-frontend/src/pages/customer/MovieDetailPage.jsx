import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Toast } from '../../components/common/Toast'
import { useToast } from '../../hooks/useToast'
import { Icon } from '../../components/common/Icons'
import { CustomerLayout } from '../../components/layout/CustomerLayout'
import { TrailerModal } from '../../components/common/TrailerModal'
import { ErrorState, EmptyState } from '../../components/common/StateViews'
import { FilmStrip } from '../../components/movie/FilmStrip'
import { MovieReviewsSection } from '../../components/movie/MovieReviewsSection'
import { useQuery } from '../../hooks/useQuery'
import { useAuth } from '../../hooks/useAuth'
import { getMovie, getShowtimes } from '../../services/catalogService'
import {
  buildDays,
  formatDuration,
  formatPrice,
  formatReleaseDate,
  formatTime,
  posterOf,
  STATUS_LABELS,
  youtubeId
} from '../../utils/movie'
import '../../styles/catalog.css'

const FORMAT_ORDER = ['2D', '3D', 'IMAX']

function NotFound() {
  return (
    <div className="wrap catalog-page">
      <div className="state-box">
        <strong>Không tìm thấy phim</strong>
        <p>Phim này không tồn tại hoặc đã ngừng chiếu.</p>
        <Link to="/movies" className="btn btn-gold btn-sm">
          Xem danh sách phim
        </Link>
      </div>
    </div>
  )
}

function Showtimes({ movieId, days, onPick }) {
  const [selected, setSelected] = useState(() => days[0].iso)
  const fetcher = useCallback(() => getShowtimes(movieId, selected), [movieId, selected])
  const { data, error, loading, reload } = useQuery(fetcher)

  const groups = FORMAT_ORDER.map((fmt) => ({
    fmt,
    items: (data ?? []).filter((s) => s.format === fmt)
  })).filter((g) => g.items.length > 0)

  return (
    <section className="detail-showtimes" aria-labelledby="stTitle">
      <h2 id="stTitle" className="detail-h2">
        Lịch chiếu
      </h2>
      <FilmStrip days={days} selected={selected} onSelect={setSelected} />

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <div className="state-box" aria-busy="true">
          <p>Đang tải lịch chiếu...</p>
        </div>
      ) : groups.length === 0 ? (
        <EmptyState title="Chưa có suất chiếu">Không có suất chiếu nào trong ngày này. Hãy thử chọn ngày khác.</EmptyState>
      ) : (
        groups.map((g) => (
          <div key={g.fmt} className="st-group">
            <h3 className="st-format">
              <span className="tag">{g.fmt}</span>
            </h3>
            <div className="st-list">
              {g.items.map((s) => (
                <button key={s.id} type="button" className="st-btn" onClick={() => onPick(s)}>
                  <strong>{formatTime(s.startTime)}</strong>
                  <small>{s.roomName}</small>
                  <small>Từ {formatPrice(s.basePrice)}</small>
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  )
}

export function MovieDetailPage() {
  const { id } = useParams()
  const validId = /^\d+$/.test(id ?? '')
  const navigate = useNavigate()
  const { user } = useAuth()
  const [toastMessage, showToast] = useToast()
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [days] = useState(() => buildDays(7))
  const [liveRating, setLiveRating] = useState(null)

  const fetcher = useCallback(() => getMovie(id), [id])
  const { data: movie, error, loading, reload } = useQuery(fetcher, { enabled: validId })

  const yt = youtubeId(movie?.trailerUrl)

  const displayRating = liveRating != null ? liveRating : movie?.averageRating

  let body
  if (!validId || error?.status === 404) {
    body = <NotFound />
  } else if (error) {
    body = (
      <div className="wrap catalog-page">
        <ErrorState message={error.message} onRetry={reload} />
      </div>
    )
  } else if (loading || !movie) {
    body = (
      <div className="wrap catalog-page" aria-busy="true">
        <div className="detail-skel" />
      </div>
    )
  } else {
    body = (
      <>
        <section className="detail-hero">
          {movie.backdropUrl && (
            <div className="detail-backdrop" style={{ backgroundImage: `url("${movie.backdropUrl}")` }} />
          )}
          <div className="wrap detail-grid">
            <div className="detail-poster poster">
              <img src={posterOf(movie)} alt={`Poster ${movie.title}`} />
              <span className={`age age-${movie.ageRating}`}>{movie.ageRating}</span>
            </div>

            <div className="detail-info">
              <p className="detail-status">{STATUS_LABELS[movie.status]}</p>
              <h1 className="detail-title">{movie.title}</h1>

              <div className="detail-meta">
                {displayRating != null && (
                  <span className="rate">
                    <Icon name="star" />
                    {Number(displayRating).toFixed(1)}
                  </span>
                )}
                <span>
                  <Icon name="clock" /> {formatDuration(movie.durationMinutes)}
                </span>
                <span>
                  <Icon name="calendar" /> {formatReleaseDate(movie.releaseDate)}
                </span>
                {(movie.formats || []).map((f) => (
                  <span key={f} className="tag">
                    {f}
                  </span>
                ))}
              </div>

              {(movie.genres || []).length > 0 && (
                <div className="chip-row">
                  {movie.genres.map((g) => (
                    <span key={g.id} className="chip static">
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              <p className="detail-synopsis">{movie.synopsis}</p>

              <dl className="detail-facts">
                {movie.director && (
                  <>
                    <dt>Đạo diễn</dt>
                    <dd>{movie.director}</dd>
                  </>
                )}
                {movie.castMembers && (
                  <>
                    <dt>Diễn viên</dt>
                    <dd>{movie.castMembers}</dd>
                  </>
                )}
                {movie.language && (
                  <>
                    <dt>Ngôn ngữ</dt>
                    <dd>{movie.language}</dd>
                  </>
                )}
                {movie.subtitle && (
                  <>
                    <dt>Phụ đề</dt>
                    <dd>{movie.subtitle}</dd>
                  </>
                )}
              </dl>

              {yt && (
                <button type="button" className="btn btn-ghost" onClick={() => setTrailerOpen(true)}>
                  <Icon name="play" />
                  <span>Xem trailer</span>
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="wrap catalog-page">
          <Showtimes
            key={movie.id}
            movieId={movie.id}
            days={days}
            onPick={(showtime) =>
              navigate(`/booking/${showtime.id}`, {
                state: { returnTo: `/movies/${movie.id}` }
              })
            }
          />

          <MovieReviewsSection
            movieId={movie.id}
            user={user}
            onRatingUpdated={setLiveRating}
          />
        </div>

        <TrailerModal isOpen={trailerOpen} ytId={yt} onClose={() => setTrailerOpen(false)} />
      </>
    )
  }

  return (
    <CustomerLayout onAddOrder={showToast}>
      {body}
      <Toast message={toastMessage} />
    </CustomerLayout>
  )
}
