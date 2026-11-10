import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { ErrorState, EmptyState } from '../common/StateViews'
import { useQuery } from '../../hooks/useQuery'
import { searchMovies } from '../../services/catalogService'
import { daysUntil, posterOf, youtubeId } from '../../utils/movie'

export function ComingSoonList({ onOpenTrailer }) {
  const fetcher = useCallback(() => searchMovies({ status: 'COMING_SOON', limit: 10 }), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const movies = data?.items ?? []

  return (
    <section className="block" id="sap-chieu" aria-labelledby="csTitle">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="sec-title" id="csTitle">
              Sắp chiếu
            </h2>
            <p className="sec-sub">
              Đánh dấu lịch ra rạp và nhận thông báo khi mở bán vé.
            </p>
          </div>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="soon" aria-busy="true" aria-label="Đang tải">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="soon-skel" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <EmptyState title="Chưa có phim sắp chiếu">Vui lòng quay lại sau.</EmptyState>
        ) : (
          <div className="soon" id="soonList">
            {movies.map((m) => {
              const [year, month, day] = String(m.releaseDate).slice(0, 10).split('-')
              const left = daysUntil(m.releaseDate)
              const yt = youtubeId(m.trailerUrl)

              return (
                <article key={m.id} className="soon-row">
                  <div className="soon-date">
                    {day}
                    <small>
                      Tháng {Number(month)}, {year}
                    </small>
                  </div>

                  <div className="soon-thumb">
                    <img src={posterOf(m)} alt="" loading="lazy" />
                  </div>

                  <div className="soon-info">
                    <h3>{m.title}</h3>
                    <p>{m.synopsis}</p>
                    <div className="card-meta">
                      <span
                        className={`age age-${m.ageRating}`}
                        style={{ position: 'static', height: 22, fontSize: 12 }}
                      >
                        {m.ageRating}
                      </span>
                      <span className="countdown">
                        {left > 0 ? `Còn ${left} ngày` : 'Khởi chiếu hôm nay'}
                      </span>
                      <span>{(m.genres || []).map((g) => g.name).join(', ')}</span>
                    </div>
                  </div>

                  <div className="soon-actions">
                    <Link to={`/movies/${m.id}`} className="btn btn-gold btn-sm">
                      Tìm hiểu thêm
                    </Link>
                    {yt && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenTrailer(yt)}
                      >
                        <Icon name="play" />
                        <span>Trailer</span>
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
