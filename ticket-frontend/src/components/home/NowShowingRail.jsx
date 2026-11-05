import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { ErrorState, EmptyState } from '../common/StateViews'
import { useQuery } from '../../hooks/useQuery'
import { searchMovies } from '../../services/catalogService'
import { posterOf, youtubeId } from '../../utils/movie'

export function NowShowingRail({ onOpenTrailer }) {
  const fetcher = useCallback(() => searchMovies({ status: 'NOW_SHOWING', limit: 12 }), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const movies = data?.items ?? []

  return (
    <section className="block" id="dang-chieu" aria-labelledby="nsTitle">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="sec-title" id="nsTitle">
              Đang chiếu
            </h2>
            <p className="sec-sub">
              Suất chiếu mở bán đến hết tuần. Kéo ngang để xem thêm phim.
            </p>
          </div>
          <Link to="/movies" className="link-more">
            Xem tất cả phim
          </Link>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="rail" aria-busy="true" aria-label="Đang tải">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="movie-skel" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <EmptyState title="Chưa có phim đang chiếu">Vui lòng quay lại sau.</EmptyState>
        ) : (
          <div className="rail" id="nowRail">
            {movies.map((m) => {
              const yt = youtubeId(m.trailerUrl)
              return (
                <article key={m.id} className="card">
                  <div className="poster">
                    <Link to={`/movies/${m.id}`} aria-label={m.title}>
                      <img src={posterOf(m)} alt={`Poster ${m.title}`} loading="lazy" />
                    </Link>
                    <span className={`age age-${m.ageRating}`}>{m.ageRating}</span>
                    {yt && (
                      <button
                        type="button"
                        className="play-overlay"
                        onClick={() => onOpenTrailer(yt)}
                        aria-label={`Xem trailer ${m.title}`}
                      >
                        <Icon name="play" />
                      </button>
                    )}
                  </div>

                  <h3>
                    <Link to={`/movies/${m.id}`}>{m.title}</Link>
                  </h3>

                  <div className="card-meta">
                    {m.averageRating != null && (
                      <span className="rate">
                        <Icon name="star" />
                        {Number(m.averageRating).toFixed(1)}
                      </span>
                    )}
                    <span>{m.durationMinutes} phút</span>
                    {(m.formats || []).map((f) => (
                      <span key={f} className="tag">
                        {f}
                      </span>
                    ))}
                  </div>

                  <div className="card-actions">
                    <Link to={`/movies/${m.id}`} className="btn btn-gold btn-sm">
                      Đặt vé ngay
                    </Link>
                    {yt && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenTrailer(yt)}
                      >
                        Trailer
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
