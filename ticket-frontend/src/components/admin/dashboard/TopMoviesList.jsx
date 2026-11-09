import { formatNumber, formatVnd } from '../../../utils/format'
import { posterOf } from '../../../utils/movie'

export function TopMoviesList({ movies }) {
  const best = Math.max(...movies.map((m) => m.ticketRevenue), 1)

  return (
    <section className="chart-card" aria-labelledby="top-movies-title">
      <header className="chart-head">
        <h2 id="top-movies-title">Top phim theo doanh thu vé</h2>
      </header>

      {movies.length === 0 ? (
        <p className="chart-empty">Chưa có phim nào bán được vé trong khoảng này.</p>
      ) : (
        <ol className="top-movies">
          {movies.map((movie, i) => (
            <li key={movie.movieId}>
              <span className="top-rank">{i + 1}</span>
              <img className="thumb" src={posterOf(movie)} alt="" loading="lazy" />
              <div className="top-body">
                <div className="top-line">
                  <strong className="top-title">{movie.title}</strong>
                  <strong className="top-revenue">{formatVnd(movie.ticketRevenue)}</strong>
                </div>
                <div className="top-bar" aria-hidden="true">
                  <span style={{ width: `${(movie.ticketRevenue / best) * 100}%` }} />
                </div>
                <small>{formatNumber(movie.ticketsSold)} vé đã bán</small>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
