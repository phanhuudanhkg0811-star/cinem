import { Link } from 'react-router-dom'
import { Icon } from '../common/Icons'
import { formatReleaseDate, posterOf, STATUS_LABELS } from '../../utils/movie'
import '../../styles/catalog.css'

export function MovieCard({ movie }) {
  const comingSoon = movie.status === 'COMING_SOON'
  return (
    <article className="card movie-card">
      <Link to={`/movies/${movie.id}`} className="movie-card-link" aria-label={movie.title}>
        <div className="poster">
          <img src={posterOf(movie)} alt={`Poster ${movie.title}`} loading="lazy" />
          <span className={`age age-${movie.ageRating}`}>{movie.ageRating}</span>
        </div>
        <h3>{movie.title}</h3>
      </Link>

      <div className="card-meta">
        {movie.averageRating != null && (
          <span className="rate">
            <Icon name="star" />
            {Number(movie.averageRating).toFixed(1)}
          </span>
        )}
        <span>{movie.durationMinutes} phút</span>
        {(movie.formats || []).map((f) => (
          <span key={f} className="tag">
            {f}
          </span>
        ))}
      </div>
      <p className="movie-card-sub">
        {comingSoon
          ? `Khởi chiếu ${formatReleaseDate(movie.releaseDate)}`
          : (movie.genres || []).map((g) => g.name).join(', ') || STATUS_LABELS[movie.status]}
      </p>
    </article>
  )
}
