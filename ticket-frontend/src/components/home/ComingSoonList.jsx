import { Icon } from '../common/Icons'
import { MOVIES, dayDiff } from '../../services/mockData'

export function ComingSoonList({ onOpenTrailer, onMoreInfo }) {
  const comingSoon = MOVIES.filter((m) => m.status === 'COMING_SOON')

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

        <div className="soon" id="soonList">
          {comingSoon.map((m) => {
            const d = new Date(m.release + 'T00:00:00')
            const left = dayDiff(m.release)

            return (
              <article key={m.id} className="soon-row">
                <div className="soon-date">
                  {String(d.getDate()).padStart(2, '0')}
                  <small>
                    Tháng {d.getMonth() + 1}, {d.getFullYear()}
                  </small>
                </div>

                <div className="soon-thumb">
                  <img src={m.poster} alt="" loading="lazy" />
                </div>

                <div className="soon-info">
                  <h3>{m.title}</h3>
                  <p>{m.synopsis}</p>
                  <div className="card-meta">
                    <span
                      className={`age age-${m.age}`}
                      style={{ position: 'static', height: 22, fontSize: 12 }}
                    >
                      {m.age}
                    </span>
                    <span className="countdown">
                      {left > 0 ? `Còn ${left} ngày` : 'Khởi chiếu hôm nay'}
                    </span>
                    <span>{m.genres.join(', ')}</span>
                  </div>
                </div>

                <div className="soon-actions">
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => onMoreInfo(m.id)}
                  >
                    Tìm hiểu thêm
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenTrailer(m.yt)}
                  >
                    <Icon name="play" />
                    <span>Trailer</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

