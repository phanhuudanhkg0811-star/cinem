import { Link } from 'react-router-dom';
import { Star, Clock, Play, Ticket, Sparkles } from 'lucide-react';

export default function MovieCard({ movie, onOpenTrailer }) {
  const isNowShowing = movie.status === 'now_showing';

  const getAgeRatingBadge = (rating) => {
    switch (rating) {
      case 'T18':
      case 'C18':
        return 'bg-red-600 text-white';
      case 'T16':
      case 'C16':
        return 'bg-[#f26b38] text-white';
      case 'T13':
      case 'C13':
        return 'bg-amber-500 text-white';
      case 'P':
      default:
        return 'bg-emerald-600 text-white';
    }
  };

  return (
    <div
      className={`group relative flex flex-col h-full rounded-2xl overflow-hidden bg-white border transition-all duration-300 hover:-translate-y-1.5 ${
        isNowShowing
          ? 'border-orange-200/90 hover:border-[#f26b38] shadow-sm hover:shadow-xl hover:shadow-orange-500/15'
          : 'border-gray-200/80 hover:border-gray-300 shadow-2xs'
      }`}
    >
      {/* Poster Box */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-gray-100 rounded-t-2xl">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Badges: Age Rating & Marquee Lights Status (Idea 1.4) */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10">
          <span className={`px-2 py-0.5 rounded text-[11px] font-black shadow-sm ${getAgeRatingBadge(movie.ageRating)}`}>
            {movie.ageRating}
          </span>

          {/* Marquee Lights Indicator */}
          {isNowShowing ? (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f26b38] text-white text-[9px] font-black uppercase tracking-wider marquee-glow-badge shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse" />
              <span>ĐANG CHIẾU</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 text-gray-300 text-[9px] font-bold uppercase tracking-wider backdrop-blur-xs">
              <span>SẮP CHIẾU</span>
            </div>
          )}
        </div>

        {/* Formats Tag Top Right Bottom */}
        <div className="absolute bottom-2.5 left-2.5 flex gap-1 pointer-events-none z-10">
          {movie.formats.map((fmt) => (
            <span
              key={fmt}
              className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white backdrop-blur-xs"
            >
              {fmt}
            </span>
          ))}
        </div>

        {/* Hover Overlay with Trailer & Buy Button */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-4 z-20">
          {onOpenTrailer && (
            <button
              type="button"
              onClick={() => onOpenTrailer(movie)}
              className="w-12 h-12 rounded-full bg-[#f26b38] text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-transform shadow-lg cursor-pointer mb-3"
              title="Xem trailer"
            >
              <Play className="w-5 h-5 ml-0.5 fill-current" />
            </button>
          )}

          <Link
            to={`/movies/${movie.id}`}
            className="w-full py-2 px-3 rounded-lg text-xs font-black bg-white text-[#f26b38] hover:bg-[#f26b38] hover:text-white transition-colors flex items-center justify-center gap-1.5 shadow-md uppercase tracking-wider"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>MUA VÉ NGAY</span>
          </Link>
        </div>
      </div>

      {/* Movie Info */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div className="space-y-1">
          {/* Movie Title */}
          <h3 className="font-extrabold text-sm sm:text-base text-[#333333] group-hover:text-[#f26b38] transition-colors line-clamp-1 uppercase">
            <Link to={`/movies/${movie.id}`}>
              {movie.title}
            </Link>
          </h3>

          {/* Genres */}
          <div className="text-[11px] font-medium text-gray-500 truncate">
            {movie.genres.join(' • ')}
          </div>

          {/* Rating and Duration */}
          <div className="flex items-center gap-2 text-xs text-gray-500 pt-0.5">
            <div className="flex items-center gap-1 text-[#f26b38] font-bold">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{movie.rating}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1 text-gray-500 font-medium">
              <Clock className="w-3 h-3" />
              <span>{movie.duration} phút</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <Link
          to={`/movies/${movie.id}`}
          className="w-full py-2 rounded-lg text-xs font-black bg-[#f26b38] hover:bg-[#d9531e] active:bg-[#c44917] text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs uppercase tracking-wider"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>Mua Vé</span>
        </Link>
      </div>
    </div>
  );
}
