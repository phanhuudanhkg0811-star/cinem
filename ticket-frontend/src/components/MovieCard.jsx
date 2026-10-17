import { Link } from 'react-router-dom';
import { Star, Clock, Play, Ticket } from 'lucide-react';

export default function MovieCard({ movie, onOpenTrailer }) {
  const getAgeRatingBadge = (rating) => {
    switch (rating) {
      case 'T18':
        return 'bg-red-500/20 text-red-400 border-red-500/40';
      case 'T16':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
      case 'T13':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'P':
      default:
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
    }
  };

  return (
    <div className="group glass-card rounded-2xl overflow-hidden flex flex-col h-full border border-white/5 bg-slate-900/60 transition-all duration-300 hover:border-rose-500/40 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-rose-950/40">
      {/* Poster image container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-950">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

        {/* Format & Age badges top */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border backdrop-blur-md ${getAgeRatingBadge(movie.ageRating)}`}>
            {movie.ageRating}
          </span>

          <div className="flex gap-1">
            {movie.formats.map((fmt) => (
              <span
                key={fmt}
                className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-black/60 border border-white/20 text-white backdrop-blur-md"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Trailer play button overlay */}
        {onOpenTrailer && (
          <button
            type="button"
            onClick={() => onOpenTrailer(movie)}
            className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-rose-600/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300 shadow-lg shadow-rose-600/50 hover:bg-rose-500 active:scale-95"
            title="Xem Trailer"
          >
            <Play className="w-5 h-5 ml-0.5 fill-current" />
          </button>
        )}

        {/* Rating chip bottom-left */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-xs font-bold text-amber-400 backdrop-blur-md">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{movie.rating}</span>
          <span className="text-[10px] text-slate-400 font-normal">({movie.reviewCount})</span>
        </div>

        {/* Duration bottom-right */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 text-[11px] text-slate-300 font-medium bg-black/70 px-2 py-1 rounded-lg backdrop-blur-md">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{movie.duration}p</span>
        </div>
      </div>

      {/* Movie Details Content */}
      <div className="p-4 flex flex-col flex-grow justify-between">
        <div>
          <div className="text-xs text-rose-400 font-medium line-clamp-1 mb-1">
            {movie.genres.join(' • ')}
          </div>

          <h3 className="font-bold text-base text-white group-hover:text-rose-400 transition-colors line-clamp-1 mb-1">
            <Link to={`/movies/${movie.id}`}>
              {movie.title}
            </Link>
          </h3>

          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
            {movie.synopsis}
          </p>
        </div>

        {/* Action button */}
        <div className="pt-2 border-t border-white/5 flex gap-2">
          <Link
            to={`/movies/${movie.id}`}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/25"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Đặt Vé Ngay</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
