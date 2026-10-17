import { Link } from 'react-router-dom';
import { Star, Clock, Play, Ticket } from 'lucide-react';

export default function MovieCard({ movie, onOpenTrailer }) {
  const getAgeRatingBadge = (rating) => {
    switch (rating) {
      case 'T18':
        return 'bg-red-950/90 text-red-300 border-red-600/50';
      case 'T16':
        return 'bg-amber-950/90 text-amber-300 border-amber-600/50';
      case 'T13':
        return 'bg-yellow-950/90 text-yellow-300 border-yellow-600/50';
      case 'P':
      default:
        return 'bg-emerald-950/90 text-emerald-300 border-emerald-600/50';
    }
  };

  return (
    <div className="group relative flex flex-col h-full rounded-xl overflow-hidden bg-[#13151b] border border-white/[0.07] hover:border-red-600/50 transition-all duration-200 hover:-translate-y-1 shadow-md hover:shadow-xl hover:shadow-black/70">
      {/* Poster Media Box */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-black">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Gradient blend to card body */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#13151b] via-transparent to-black/30" />

        {/* Badges: Age Rating & Formats */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <span className={`px-2 py-0.5 rounded text-[10px] font-black border backdrop-blur-sm ${getAgeRatingBadge(movie.ageRating)}`}>
            {movie.ageRating}
          </span>

          <div className="flex gap-1">
            {movie.formats.map((fmt) => (
              <span
                key={fmt}
                className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-black/70 border border-white/15 text-zinc-300 backdrop-blur-sm"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Play Trailer Button overlay */}
        {onOpenTrailer && (
          <button
            type="button"
            onClick={() => onOpenTrailer(movie)}
            className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/70 text-white border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200 hover:bg-red-600 hover:border-red-600 cursor-pointer shadow-lg"
            title="Xem trailer"
          >
            <Play className="w-5 h-5 ml-0.5 fill-current" />
          </button>
        )}
      </div>

      {/* Movie Info */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-zinc-400 truncate">
            {movie.genres.join(' • ')}
          </div>

          <h3 className="font-bold text-sm sm:text-base text-white group-hover:text-red-500 transition-colors line-clamp-1">
            <Link to={`/movies/${movie.id}`}>
              {movie.title}
            </Link>
          </h3>

          <div className="flex items-center gap-2 text-xs text-zinc-400 pt-0.5">
            <div className="flex items-center gap-1 text-amber-400 font-semibold">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{movie.rating}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1 text-zinc-400">
              <Clock className="w-3 h-3" />
              <span>{movie.duration} phút</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <Link
          to={`/movies/${movie.id}`}
          className="w-full py-2.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 active:bg-red-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-red-900/30"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>Mua Vé</span>
        </Link>
      </div>
    </div>
  );
}
