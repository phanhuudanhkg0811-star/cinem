import { Icon } from '../common/Icons'
import { MOVIES } from '../../services/mockData'

export function NowShowingRail({ onOpenTrailer, onBookMovie }) {
  const nowShowing = MOVIES.filter((m) => m.status === 'NOW_SHOWING')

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
          <a href="#" className="link-more">
            Xem tất cả phim
          </a>
        </div>

        <div className="rail" id="nowRail">
          {nowShowing.map((m) => (
            <article key={m.id} className="card">
              <div className="poster">
                <img src={m.poster} alt={`Poster ${m.title}`} loading="lazy" />
                <span className={`age age-${m.age}`}>{m.age}</span>
                <button
                  type="button"
                  className="play-overlay"
                  onClick={() => onOpenTrailer(m.yt)}
                  aria-label={`Xem trailer ${m.title}`}
                >
                  <Icon name="play" />
                </button>
              </div>

              <h3>{m.title}</h3>

              <div className="card-meta">
                {m.rating && (
                  <span className="rate">
                    <Icon name="star" />
                    {m.rating}
                  </span>
                )}
                <span>{m.duration} phút</span>
                {m.formats.map((f) => (
                  <span key={f} className="tag">
                    {f}
                  </span>
                ))}
              </div>

              <div className="card-actions">
                <a
                  href="#dat-ve"
                  className="btn btn-gold btn-sm"
                  onClick={() => onBookMovie(m.id)}
                >
                  Đặt vé ngay
                </a>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onOpenTrailer(m.yt)}
                >
                  Trailer
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

